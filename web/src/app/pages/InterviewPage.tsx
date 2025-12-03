import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { InterviewSessionDto } from '@shared-types';
import { AppShell } from '../components/AppShell';
import { StatusBadge } from '../components/StatusBadge';
import { MicButton } from '../components/MicButton';
import { useInterviewSession } from '../hooks/useInterviewSession';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import styles from './InterviewPage.module.css';

export function InterviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const initialSession = (location.state as { session?: InterviewSessionDto } | null)?.session;

  if (!id) {
    return <Navigate to="/jobs" />;
  }

  const interviewSession = useInterviewSession(id, initialSession);
  const {
    session,
    status,
    error,
    isLoading,
    audioSrc,
    isSpeaking,
    pendingSpeechCount,
    submitAnswer,
    refresh,
    onAudioEnded,
  } = interviewSession;

  const transcriptRef = useRef('');
  const resetRef = useRef<() => void>(() => undefined);

  const handleSilence = useCallback(() => {
    const latest = transcriptRef.current.trim();
    if (!latest) return;
    submitAnswer({
      answerText: latest,
      transcriptRaw: latest,
    });
    resetRef.current();
  }, [submitAnswer]);

  const {
    transcript,
    isListening,
    isSupported,
    start,
    stop,
    reset,
  } = useSpeechRecognition({
    onSilence: handleSilence,
  });

  const autoListenRef = useRef<string | null>(null);
  const isCompleted = session?.interview.status === 'completed';
  const totalQuestions = session?.totalQuestions ?? 0;
  const answeredCount = session?.answeredCount ?? 0;
  const topicProgress = session?.topicProgress ?? {};
  const questionsPerTopic = session?.questionsPerTopic ?? 0;
  const perTopicTarget = useMemo(() => {
    if (questionsPerTopic > 0) {
      return questionsPerTopic;
    }
    const topicCount = session?.interview.job.topics.length ?? 1;
    const total = session?.totalQuestions ?? topicCount;
    return Math.max(1, Math.ceil(total / topicCount));
  }, [questionsPerTopic, session]);
  const currentOrder = session?.currentQuestion?.order ?? answeredCount;
  const progressPercent =
    totalQuestions > 0
      ? Math.min(currentOrder, totalQuestions) / totalQuestions
      : 0;
  const displayTopicEntries = useMemo(() => {
    return Object.entries(topicProgress).map(([topic, count]) => {
      const isActive =
        !isCompleted && session?.currentQuestion?.topic === topic;
      const target = perTopicTarget;
      const displayCount = Math.min(
        count + (isActive ? 1 : 0),
        target,
      );
      return [topic, displayCount] as const;
    });
  }, [
    topicProgress,
    isCompleted,
    session?.currentQuestion?.topic,
    perTopicTarget,
  ]);

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    resetRef.current = reset;
  }, [reset]);

  const attemptAutoListen = useCallback(() => {
    if (!isSupported || isCompleted || isListening || pendingSpeechCount > 0) {
      return;
    }
    start();
  }, [isSupported, isCompleted, isListening, start, pendingSpeechCount]);

  const toggleMic = () => {
    if (isListening) {
      stop();
      handleSilence();
    } else {
      start();
    }
  };

  const manualSubmit = useCallback(() => {
    if (!transcript.trim()) return;
    submitAnswer({
      answerText: transcript.trim(),
      transcriptRaw: transcript.trim(),
    });
    reset();
  }, [submitAnswer, transcript, reset]);

  useEffect(() => {
    if (isCompleted && isListening) {
      stop();
    }
  }, [isCompleted, isListening, stop]);

  useEffect(() => {
    if ((isSpeaking || pendingSpeechCount > 0) && isListening) {
      stop();
    }
  }, [isSpeaking, pendingSpeechCount, isListening, stop]);

  const handleAudioComplete = useCallback(() => {
    onAudioEnded();
  }, [onAudioEnded]);

  useEffect(() => {
    if (!session?.currentQuestion?.id || isCompleted) return;
    if (isSpeaking || pendingSpeechCount > 0) {
      autoListenRef.current = null;
      return;
    }
    if (autoListenRef.current === session.currentQuestion.id) return;
    autoListenRef.current = session.currentQuestion.id;
    attemptAutoListen();
  }, [
    session?.currentQuestion?.id,
    isSpeaking,
    isCompleted,
    attemptAutoListen,
  ]);

  if (!session && isLoading) {
    return (
      <AppShell title="Loading interview">
        <p className={styles.loading}>Loading interview…</p>
      </AppShell>
    );
  }

  if (!session) {
    return (
      <AppShell title="Interview not found">
        <button className={styles.backButton} onClick={() => navigate('/jobs')}>
          Back to jobs
        </button>
      </AppShell>
    );
  }

  const computedStatus = isListening ? 'listening' : status;

  return (
    <AppShell
      title={session.interview.job.title}
      actions={
        <button className={styles.refreshButton} onClick={refresh}>
          Refresh
        </button>
      }
    >
      {audioSrc && (
        <audio
          src={audioSrc}
          autoPlay
          onEnded={handleAudioComplete}
          onError={handleAudioComplete}
          className={styles.hiddenAudio}
        />
      )}

      <div className={styles.statusRow}>
        <div>
          <p className={styles.topics}>
            Topics: {session.interview.job.topics.join(', ')}
          </p>
          <p className={styles.progressText}>
            Question {Math.min(currentOrder, totalQuestions)} of {totalQuestions}
          </p>
          {isCompleted && (
            <p className={styles.completed}>
              Interview completed at{' '}
              {session.interview.completedAt
                ? new Date(session.interview.completedAt).toLocaleString()
                : ''}
            </p>
          )}
        </div>
        <StatusBadge status={computedStatus} />
      </div>

      <div className={styles.progressWrapper}>
        <div className={styles.progressBar}>
          <span style={{ width: `${progressPercent * 100}%` }} />
        </div>
        {displayTopicEntries.length > 0 && (
          <div className={styles.topicProgress}>
            {displayTopicEntries.map(([topic, count]) => (
              <span key={topic}>
                {topic}: {Math.min(count, perTopicTarget)}/
                {perTopicTarget}
              </span>
            ))}
          </div>
        )}
      </div>

      {isCompleted && (
        <div className={styles.completionBanner}>
          <div>
            <h3>Interview complete</h3>
            <p>Review detailed feedback to see how you performed.</p>
          </div>
          <button
            className={styles.reviewButton}
            onClick={() => navigate(`/interviews/${session.interview.id}/review`)}
          >
            View results
          </button>
        </div>
      )}

      {error && <p className={styles.error}>{error}</p>}

      <section className={styles.questionCard}>
        <div className={styles.cardHeader}>
          <h2>Current Question</h2>
          {session.currentQuestion && (
            <span className={styles.order}>#{session.currentQuestion.order}</span>
          )}
        </div>
        <p className={styles.questionText}>
          {session.currentQuestion?.text ||
            'No more questions. Great job completing the interview!'}
        </p>
      </section>

      <section className={styles.controls}>
        <MicButton
          isListening={isListening}
          disabled={!isSupported || isCompleted || !session.currentQuestion}
          onClick={toggleMic}
        />
        {!isSupported && (
          <p className={styles.warning}>
            Your browser does not support the Speech Recognition API.
          </p>
        )}
        <button
          className={styles.submitButton}
          onClick={manualSubmit}
          disabled={!transcript.trim()}
        >
          Submit answer
        </button>
      </section>

      <section className={styles.transcriptSection}>
        <label>Transcript</label>
        <textarea
          value={transcript}
          readOnly
          placeholder="Speak into the mic to capture your answer…"
        />
      </section>

    </AppShell>
  );
}

