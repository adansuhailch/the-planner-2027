import { messages } from './messages';

export function App() {
  return (
    <main>
      <h1>{messages.appName}</h1>
      <p>{messages.slogan}</p>
      <p>{messages.setupNotice}</p>
    </main>
  );
}
