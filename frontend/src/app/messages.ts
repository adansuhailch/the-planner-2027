/** All interface text lives here, so more languages can be added later. */
export const messages = {
  appName: 'The Planner 2027',
  skipLink: 'Skip to content',
  navLabel: 'Main',
  notAvailable: 'Not available yet',
  pages: {
    today: { title: 'Today', description: 'Your goals for the day will appear here.' },
    goals: { title: 'Goals', description: 'You will create and manage goals here.' },
    calendar: { title: 'Calendar', description: 'Your days, weeks and months will appear here.' },
    progress: { title: 'Progress', description: 'Your streaks and reports will appear here.' },
    more: { title: 'More', description: 'Settings, export and restore will appear here.' },
  },
} as const;
