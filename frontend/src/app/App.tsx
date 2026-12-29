import { useState } from 'react';
import { NavLink, Route, Routes } from 'react-router';
import { Guide, isFirstVisit } from '../components/Guide';
import { OfflineNotice } from '../components/OfflineNotice';
import { PageShell } from '../components/PageShell';
import { CalendarScreen } from '../features/calendar/CalendarScreen';
import { GoalsScreen } from '../features/goals/GoalsScreen';
import { ProgressScreen } from '../features/progress/ProgressScreen';
import { SpecialDays } from '../features/more/SpecialDays';
import { RestDays } from '../features/more/RestDays';
import { BackupPanel } from '../features/more/BackupPanel';
import { TodayScreen } from '../features/today/TodayScreen';
import { messages } from './messages';
import { pages } from './pages';
import styles from './App.module.css';

/** The router itself is added in main.tsx, so tests can supply their own. */
export function App() {
  const [guide, setGuide] = useState(isFirstVisit);
  return (
    <div className={styles.layout}>
      <a className={styles.skip} href="#content">
        {messages.skipLink}
      </a>
      <nav className={styles.nav} aria-label={messages.navLabel}>
        {pages.map(({ path, title, icon: Icon }) => (
          <NavLink key={path} to={path} end={path === '/'} className={styles.link}>
            <Icon aria-hidden="true" />
            {title}
          </NavLink>
        ))}
      </nav>
      <main id="content" className={styles.main} tabIndex={-1}>
        {guide && <Guide onClose={() => setGuide(false)} />}
        <OfflineNotice />
        <Routes>
          {pages.map(({ path, title, description }) => (
            <Route
              key={path}
              path={path}
              element={
                <PageShell title={title} description={description}>
                  {path === '/goals' ? (
                    <GoalsScreen />
                  ) : path === '/' ? (
                    <TodayScreen />
                  ) : path === '/calendar' ? (
                    <CalendarScreen />
                  ) : path === '/progress' ? (
                    <ProgressScreen />
                  ) : path === '/more' ? (
                    <>
                      <button className={styles.help} onClick={() => setGuide(true)}>
                        {messages.guide.open}
                      </button>
                      <SpecialDays />
                      <RestDays />
                      <BackupPanel />
                    </>
                  ) : undefined}
                </PageShell>
              }
            />
          ))}
          <Route path="*" element={<PageShell {...messages.pages.today} />} />
        </Routes>
      </main>
    </div>
  );
}
