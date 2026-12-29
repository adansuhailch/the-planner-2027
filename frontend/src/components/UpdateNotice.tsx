import { useRegisterSW } from 'virtual:pwa-register/react';
import { messages } from '../app/messages';
import styles from './UpdateNotice.module.css';

const text = messages.update;

export function UpdateNotice() {
  const {
    needRefresh: [ready, setReady],
    updateServiceWorker,
  } = useRegisterSW({
    // Look for a new version on return to the app and every hour.
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const check = () => {
        if (navigator.onLine) registration.update().catch(() => {});
      };
      setInterval(check, 3_600_000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
    },
  });

  if (!ready) return null;
  return (
    <div className={styles.notice} role="status">
      <strong>{text.ready}</strong>
      <button onClick={() => void updateServiceWorker(true)}>{text.accept}</button>
      <button onClick={() => setReady(false)}>{text.later}</button>
    </div>
  );
}
