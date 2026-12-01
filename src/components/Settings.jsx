import { PROVIDERS } from '../lib/llm.js';

export default function Settings({ settings, setSettings, resume, setResume, children }) {
  const provider = PROVIDERS[settings.provider] || PROVIDERS.gemini;
  return (
    <main className="settings panel">
      <h2>AI settings</h2>
      <label>Provider
        <select value={settings.provider}
          onChange={(e) => setSettings({ provider: e.target.value, apiKey: '', model: '' })}>
          {Object.entries(PROVIDERS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
        </select>
      </label>
      <label>API key
        <input type="password" autoComplete="off" value={settings.apiKey}
          onChange={(e) => setSettings({ ...settings, apiKey: e.target.value.trim() })} />
      </label>
      <p className="hint">
        <a href={provider.keyUrl} target="_blank" rel="noopener noreferrer">Get a key</a>. It is stored unencrypted
        in this browser and sent only to {provider.label}. Do not use this on a shared computer. AI actions send your
        resume and the job description to {provider.label}.
      </p>
      <label>Model (leave empty for {provider.model})
        <input value={settings.model} placeholder={provider.model}
          onChange={(e) => setSettings({ ...settings, model: e.target.value })} />
      </label>
      <h2>Your resume</h2>
      <label>Paste as plain text
        <textarea rows="12" value={resume} onChange={(e) => setResume(e.target.value)} />
      </label>
      <h2>Reminders</h2>
      <p className="hint">Reminders appear while the app is open.</p>
      <button onClick={() => {
        if (typeof Notification === 'undefined') window.alert('Notifications are not supported here.');
        else Notification.requestPermission().then((p) => window.alert(`Notification permission: ${p}`));
      }}>Enable browser notifications</button>
      {children}
    </main>
  );
}
