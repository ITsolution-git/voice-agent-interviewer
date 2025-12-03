import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { InterviewReviewDto } from '@shared-types';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../hooks/useAuth';
import styles from './InterviewReviewPage.module.css';

export function InterviewReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { api } = useAuth();
  const [review, setReview] = useState<InterviewReviewDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let isMounted = true;
    setIsLoading(true);
    setError(null);
    api
      .get<InterviewReviewDto>(`/interviews/${id}/review`)
      .then((data) => {
        if (isMounted) {
          setReview(data);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : 'Unable to load interview',
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [api, id]);

  const topicAverages = useMemo(() => {
    if (!review) return [];
    const totals: Record<
      string,
      { sum: number; count: number }
    > = {};
    review.questions.forEach((question) => {
      if (typeof question.score === 'number' && question.topic) {
        if (!totals[question.topic]) {
          totals[question.topic] = { sum: 0, count: 0 };
        }
        totals[question.topic].sum += question.score;
        totals[question.topic].count += 1;
      }
    });
    return Object.entries(totals).map(([topic, { sum, count }]) => ({
      topic,
      average: count ? sum / count : 0,
    }));
  }, [review]);

  if (!id) {
    return <Navigate to="/jobs" replace />;
  }

  if (isLoading) {
    return (
      <AppShell title="Loading results">
        <p className={styles.message}>Loading interview details…</p>
      </AppShell>
    );
  }

  if (error || !review) {
    return (
      <AppShell title="Review unavailable">
        <p className={styles.error}>{error ?? 'Interview not found.'}</p>
        <button
          className={styles.backButton}
          onClick={() => navigate('/jobs')}
        >
          Back to jobs
        </button>
      </AppShell>
    );
  }

  const completedLabel = review.interview.completedAt
    ? new Date(review.interview.completedAt).toLocaleString()
    : '—';

  return (
    <AppShell
      title={`Results: ${review.interview.job.title}`}
      actions={
        <button
          className={styles.backButton}
          onClick={() => navigate('/jobs')}
        >
          Back to jobs
        </button>
      }
    >
      <section className={styles.summary}>
        <div>
          <p className={styles.meta}>
            Topics: {review.interview.job.topics.join(', ')}
          </p>
          <p className={styles.meta}>Completed: {completedLabel}</p>
          <p className={styles.meta}>
            Total questions: {review.interview.totalQuestions}
          </p>
        </div>
        {topicAverages.length > 0 && (
          <div className={styles.topicStats}>
            {topicAverages.map(({ topic, average }) => (
              <span key={topic}>
                {topic}: {average.toFixed(1)}/5
              </span>
            ))}
          </div>
        )}
      </section>

      <section className={styles.questions}>
        {review.questions.map((question) => (
          <article key={question.id} className={styles.questionCard}>
            <header className={styles.questionHeader}>
              <div>
                <p className={styles.questionOrder}>Question #{question.order}</p>
                {question.topic && (
                  <span className={styles.topicTag}>{question.topic}</span>
                )}
              </div>
              {typeof question.score === 'number' && (
                <span className={styles.scoreBadge}>Score: {question.score}/5</span>
              )}
            </header>
            <p className={styles.questionText}>{question.questionText}</p>
            {question.answerText && (
              <div className={styles.answerBlock}>
                <strong>Answer</strong>
                <p>{question.answerText}</p>
              </div>
            )}
            {question.evaluationSummary && (
              <div className={styles.answerBlock}>
                <strong>Summary</strong>
                <p>{question.evaluationSummary}</p>
              </div>
            )}
          </article>
        ))}
      </section>
    </AppShell>
  );
}

