import clsx from 'clsx';
import styles from './StatusBadge.module.css';

interface Props {
  status: 'idle' | 'listening' | 'evaluating' | 'asking';
}

const LABELS: Record<Props['status'], string> = {
  idle: 'Idle',
  listening: 'Listening…',
  evaluating: 'Evaluating…',
  asking: 'Asking next question…',
};

export function StatusBadge({ status }: Props) {
  return (
    <span className={clsx(styles.badge, styles[status])}>{LABELS[status]}</span>
  );
}

