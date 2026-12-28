import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { messages } from './messages';

describe('App', () => {
  it('shows the product name as the main heading', () => {
    expect(renderToStaticMarkup(<App />)).toContain(`<h1>${messages.appName}</h1>`);
  });
});
