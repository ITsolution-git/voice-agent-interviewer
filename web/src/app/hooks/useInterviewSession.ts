import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  InterviewNextResponseDto,
  InterviewSessionDto,
  TtsResponseDto,
} from '@shared-types';
import { useAuth } from './useAuth';

type SessionState = InterviewSessionDto | null;
type StatusState = 'idle' | 'listening' | 'evaluating' | 'asking';

export function useInterviewSession(
  interviewId: string,
  initialState?: SessionState,
) {
  const { api } = useAuth();
  const [session, setSession] = useState<SessionState>(initialState ?? null);
  const [status, setStatus] = useState<StatusState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(!initialState);
  const [speechQueue, setSpeechQueue] = useState<string[]>([]);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speechInFlightRef = useRef(false);

  const currentQuestion = session?.currentQuestion ?? null;

  const queueSpeech = useCallback((text?: string | null) => {
    if (!text?.trim()) return;
    setSpeechQueue((queue) => [...queue, text.trim()]);
  }, []);

  const fetchSession = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.get<InterviewSessionDto>(
        `/interviews/${interviewId}`,
      );
      setSession(data);
      queueSpeech(data.currentQuestion?.text);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load interview');
    } finally {
      setIsLoading(false);
    }
  }, [api, interviewId, queueSpeech]);

  const hydratedRef = useRef(false);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    if (!initialState) {
      fetchSession();
    } else {
      setSession(initialState);
      queueSpeech(initialState.currentQuestion?.text);
    }
  }, [fetchSession, initialState, queueSpeech]);

  useEffect(() => {
    if (speechInFlightRef.current) return;
    if (!speechQueue.length) return;
    speechInFlightRef.current = true;
    const nextText = speechQueue[0];
    (async () => {
      try {
        setStatus('asking');
        setIsSpeaking(true);
        const tts = await api.post<TtsResponseDto>('/tts', {
          text: nextText,
        });
        setAudioSrc(`data:audio/mp3;base64,${tts.audioBase64}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'TTS failed');
        setSpeechQueue((queue) => queue.slice(1));
        speechInFlightRef.current = false;
        setStatus('idle');
        setIsSpeaking(false);
      }
    })();
  }, [speechQueue, api]);

  const handleAudioComplete = useCallback(() => {
    setSpeechQueue((queue) => queue.slice(1));
    speechInFlightRef.current = false;
    setAudioSrc(null);
    setStatus('idle');
    setIsSpeaking(false);
  }, []);

  const applyAdvanceResponse = useCallback(
    (response: InterviewNextResponseDto) => {
      setSession((prev) => {
        if (!prev) return prev;
        const completedAt =
          response.nextQuestion === null && response.interviewStatus === 'completed'
            ? new Date().toISOString()
            : prev.interview.completedAt;
        return {
          ...prev,
          interview: {
            ...prev.interview,
            status: response.interviewStatus,
            completedAt,
            lastQuestion: response.nextQuestion ?? prev.interview.lastQuestion,
            lastEvaluation: response.evaluation ?? prev.interview.lastEvaluation,
          },
          currentQuestion: response.nextQuestion,
          evaluation: response.evaluation,
          answeredCount: response.answeredCount,
          totalQuestions: response.totalQuestions,
          topicProgress: response.topicProgress,
        };
      });
    },
    [],
  );

  const submitAnswer = useCallback(
    async ({
      answerText,
      transcriptRaw,
    }: {
      answerText?: string | null;
      transcriptRaw?: string | null;
    }) => {
      if (!currentQuestion) return;
      setStatus('evaluating');
      setError(null);
      try {
        const response = await api.post<InterviewNextResponseDto>(
          `/interviews/${interviewId}/next`,
          {
            previousQuestionId: currentQuestion.id,
            answerText,
            transcriptRaw,
          },
        );
        applyAdvanceResponse(response);
        queueSpeech('Thank you for your answer.');
        queueSpeech(response.nextQuestion?.text);
        const enqueuedSpeech =
          Boolean(response.evaluation?.followupMessage?.trim()) ||
          Boolean(response.nextQuestion?.text?.trim());
        if (!enqueuedSpeech) {
          setStatus('idle');
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to submit answer',
        );
        setStatus('idle');
      } finally {
        // Intentionally empty
      }
    },
    [api, interviewId, currentQuestion, applyAdvanceResponse, queueSpeech],
  );

  const value = useMemo(
    () => ({
      session,
      status,
      error,
      isLoading,
      audioSrc,
      submitAnswer,
      pendingSpeechCount: speechQueue.length,
      isSpeaking,
      refresh: fetchSession,
      queueSpeech,
      onAudioEnded: handleAudioComplete,
    }),
    [
      session,
      status,
      error,
      isLoading,
      audioSrc,
      submitAnswer,
      speechQueue.length,
      isSpeaking,
      fetchSession,
      queueSpeech,
      handleAudioComplete,
    ],
  );

  return value;
}

