import clsx from 'clsx';
import styles from './MicButton.module.css';

interface Props {
  isListening: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function MicButton({ isListening, disabled, onClick }: Props) {
  return (
    <button
      type="button"
      className={clsx(styles.button, isListening && styles.active)}
      disabled={disabled}
      onClick={onClick}
    >
      <span className={styles.icon}>🎙️</span>
      {isListening ? 'Listening...' : 'Start Answer'}
    </button>
  );
}

