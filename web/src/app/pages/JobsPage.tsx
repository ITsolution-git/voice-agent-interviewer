import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  InterviewDto,
  InterviewSessionDto,
  JobDto,
} from '@shared-types';
import { useAuth } from '../hooks/useAuth';
import { AppShell } from '../components/AppShell';
import styles from './JobsPage.module.css';

export function JobsPage() {
  const { api } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobDto[]>([]);
  const [interviews, setInterviews] = useState<InterviewDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [startingJobId, setStartingJobId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [jobsResponse, interviewsResponse] = await Promise.all([
          api.get<JobDto[]>('/jobs'),
          api.get<InterviewDto[]>('/interviews'),
        ]);
        setJobs(jobsResponse);
        setInterviews(interviewsResponse);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      }
    };
    load();
  }, [api]);

  const startInterview = async (jobId: string) => {
    setStartingJobId(jobId);
    setError(null);
    try {
      const session = await api.post<InterviewSessionDto>('/interviews', {
        jobId,
      });
      navigate(`/interviews/${session.interview.id}`, {
        state: { session },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start interview');
    } finally {
      setStartingJobId(null);
    }
  };

  return (
    <AppShell title="Choose a job">
      {error && <p className={styles.error}>{error}</p>}
      <section className={styles.grid}>
        {jobs.map((job) => (
          <article key={job.id} className={styles.card}>
            <h3>{job.title}</h3>
            <p>{job.description}</p>
            <div className={styles.badges}>
              {job.topics.map((topic) => (
                <span key={topic}>{topic}</span>
              ))}
            </div>
            <button
              className={styles.startButton}
              onClick={() => startInterview(job.id)}
              disabled={startingJobId === job.id}
            >
              {startingJobId === job.id ? 'Starting…' : 'Start Interview'}
            </button>
          </article>
        ))}
      </section>

      <section className={styles.listSection}>
        <div className={styles.listHeader}>
          <h2>Recent interviews</h2>
          <button
            className={styles.refreshButton}
            onClick={async () => {
              try {
                const data = await api.get<InterviewDto[]>('/interviews');
                setInterviews(data);
              } catch (err) {
                setError(
                  err instanceof Error ? err.message : 'Refresh failed',
                );
              }
            }}
          >
            Refresh
          </button>
        </div>
        {interviews.length === 0 ? (
          <p className={styles.empty}>No interviews yet.</p>
        ) : (
          <ul className={styles.interviewList}>
            {interviews.map((interview) => (
              <li key={interview.id}>
                <div>
                  <p className={styles.jobTitle}>{interview.job.title}</p>
                  <p className={styles.meta}>
                    Status: {interview.status}{' '}
                    {interview.completedAt
                      ? new Date(interview.completedAt).toLocaleString()
                      : ''}
                  </p>
                </div>
                {interview.status === 'completed' ? (
                  <button
                    className={styles.resumeButton}
                    onClick={() =>
                      navigate(`/interviews/${interview.id}/review`)
                    }
                  >
                    View results
                  </button>
                ) : (
                  <button
                    className={styles.resumeButton}
                    onClick={() => navigate(`/interviews/${interview.id}`)}
                  >
                    Resume
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}

