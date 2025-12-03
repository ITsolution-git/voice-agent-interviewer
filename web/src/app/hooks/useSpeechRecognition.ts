import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';

const SILENCE_MS = 5000;
const AMPLITUDE_THRESHOLD = 0.02;

interface UseSpeechRecognitionOptions {
  onSilence?: () => void;
}

export function useSpeechRecognition(options?: UseSpeechRecognitionOptions) {
  const { api } = useAuth();
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const lastTranscriptRef = useRef('');
  const flushChainRef = useRef(Promise.resolve());
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const silenceCallbackRef = useRef<(() => void) | undefined>(
    options?.onSilence,
  );

  useEffect(() => {
    silenceCallbackRef.current = options?.onSilence;
  }, [options?.onSilence]);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof MediaRecorder === 'undefined'
    ) {
      setIsSupported(false);
      return;
    }
    setIsSupported(true);

    return () => {
      cleanupRecorder();
    };
  }, []);

  const cleanupRecorder = () => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    clearSilenceTimer();
    setIsListening(false);
  };

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  const restartSilenceTimer = () => {
    clearSilenceTimer();
    silenceTimerRef.current = setTimeout(() => {
      silenceTimerRef.current = null;
      stop();
      silenceCallbackRef.current?.();
    }, SILENCE_MS);
  };

  const flushRecording = useCallback(
    (final = false) => {
      flushChainRef.current = flushChainRef.current.finally(async () => {
        const allChunks = recordedChunksRef.current;
        if (!allChunks.length) return;
        const combinedBlob = new Blob(allChunks, {
          type: 'audio/webm;codecs=opus',
        });
        if (combinedBlob.size === 0) return;
        const formData = new FormData();
        formData.append('audio', combinedBlob, `recording-${Date.now()}.webm`);
        try {
          const response = await api.post<{ text: string }>(
            '/stt/chunk',
            formData,
          );
          if (response?.text) {
            const normalized = response.text.trim();
            if (!normalized) {
              if (final) {
                recordedChunksRef.current = [];
              }
              return;
            }
            if (normalized.startsWith(lastTranscriptRef.current)) {
              const diff = normalized
                .slice(lastTranscriptRef.current.length)
                .trim();
              if (diff) {
                setTranscript(
                  `${lastTranscriptRef.current} ${diff}`.trim(),
                );
              }
            } else {
              setTranscript(normalized);
            }
            lastTranscriptRef.current = normalized;
          }
        } catch (error) {
          console.error('Failed to transcribe chunk', error);
        } finally {
          if (final) {
            recordedChunksRef.current = [];
          }
        }
      });
      return flushChainRef.current;
    },
    [api],
  );

  const start = useCallback(async () => {
    if (isListening) return;
    if (!isSupported) {
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      const recorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus',
      });
      recorderRef.current = recorder;
      setTranscript('');
      lastTranscriptRef.current = '';
      recordedChunksRef.current = [];

      const detectSpeech = () => {
        const bufferLength = analyser.fftSize;
        const data = new Float32Array(bufferLength);
        analyser.getFloatTimeDomainData(data);
        const rms = Math.sqrt(
          data.reduce((sum, sample) => sum + sample * sample, 0) /
            bufferLength,
        );
        return rms > AMPLITUDE_THRESHOLD;
      };

      recorder.ondataavailable = (event) => {
        if (!event.data || event.data.size === 0) return;
        recordedChunksRef.current.push(event.data);
        if (detectSpeech()) {
          restartSilenceTimer();
          flushRecording(false);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        flushRecording(true);
      };

      recorder.start(1000);
      setIsListening(true);
      restartSilenceTimer();
    } catch (error) {
      console.error('Unable to access microphone', error);
      setIsSupported(false);
    }
  }, [flushRecording, isListening, isSupported]);

  const stop = useCallback(() => {
    if (!recorderRef.current) return;
    recorderRef.current.stop();
    recorderRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setIsListening(false);
    clearSilenceTimer();
  }, []);

  const reset = useCallback(() => {
    setTranscript('');
    clearSilenceTimer();
  }, []);

  return {
    transcript,
    isListening,
    isSupported,
    start,
    stop,
    reset,
  };
}

