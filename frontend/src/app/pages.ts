import { CalendarDays, ChartColumn, Ellipsis, Stamp, Target } from 'lucide-react';
import { messages } from './messages';

/** One list drives both the routes and the navigation, so they cannot disagree. */
export const pages = [
  { path: '/', icon: Stamp, ...messages.pages.today },
  { path: '/goals', icon: Target, ...messages.pages.goals },
  { path: '/calendar', icon: CalendarDays, ...messages.pages.calendar },
  { path: '/progress', icon: ChartColumn, ...messages.pages.progress },
  { path: '/more', icon: Ellipsis, ...messages.pages.more },
];
