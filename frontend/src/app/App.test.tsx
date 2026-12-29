import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { messages } from './messages';
import { pages } from './pages';

describe('App shell', () => {
  it.each(pages)('shows $title and marks it as current', ({ path, title }) => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    );
    expect(html).toContain(`>${title}</h1>`);
    if (path === '/goals') expect(html).toContain(messages.goalForm.submit);
    else if (path === '/') expect(html).toContain(messages.today.loading);
    else if (path === '/more') expect(html).toContain(messages.backup.export);
    else if (path === '/progress') expect(html).toContain(messages.streaks.loading);
    else if (path === '/calendar') expect(html).toContain(messages.calendar.loading);
    else expect(html).toContain(messages.notAvailable);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  });
});
