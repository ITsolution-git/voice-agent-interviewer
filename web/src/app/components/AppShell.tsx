import { ReactNode } from 'react';
import { useAuth } from '../hooks/useAuth';
import styles from './AppShell.module.css';
import { Link } from 'react-router-dom';

interface Props {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function AppShell({ title, actions, children }: Props) {
  const { user, logout } = useAuth();

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div>
          <Link to="/jobs" className={styles.brand}>
            Little Zara AI
          </Link>
          {title && <span className={styles.subtitle}>{title}</span>}
        </div>
        <div className={styles.headerActions}>
          {actions}
          {user && (
            <div className={styles.userBlock}>
              <span>{user.email}</span>
              <button onClick={logout} className={styles.logoutButton}>
                Logout
              </button>
            </div>
          )}
        </div>
      </header>
      <main className={styles.content}>{children}</main>
    </div>
  );
}

