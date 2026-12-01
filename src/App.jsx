import { useEffect, useRef, useState } from 'react';
import Board from './components/Board.jsx';
import JobModal from './components/JobModal.jsx';
import Stats from './components/Stats.jsx';
import Settings from './components/Settings.jsx';
import { blankJob, followUpState, moveJob, newId, normalizeJob, sampleJobs, todayISO } from './lib/jobs.js';
import { useLocalStorage } from './lib/storage.js';

const reviveJobs = (v) => (Array.isArray(v) ? v.map(normalizeJob) : []);

export default function App() {
  const [jobs, setJobs, saveError] = useLocalStorage('jt.jobs', [], reviveJobs);
  const [resume, setResume] = useLocalStorage('jt.resume', '');
  const [settings, setSettings] = useLocalStorage('jt.settings', { provider: 'gemini', apiKey: '', model: '' });
  const [tab, setTab] = useState('board');
  const [editing, setEditing] = useState(null);
  const [today, setToday] = useState(todayISO);
  const fileRef = useRef(null);

  // Keep reminders correct if the tab stays open past midnight.
  useEffect(() => {
    const timer = setInterval(() => setToday(todayISO()), 60000);
    return () => clearInterval(timer);
  }, []);

  const overdue = jobs.filter((j) => followUpState(j, today) === 'overdue');
  const dueToday = jobs.filter((j) => followUpState(j, today) === 'today');
  const due = [...overdue, ...dueToday];

  // At most one browser notification per day, only if the user allowed it.
  useEffect(() => {
    if (!due.length || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    try {
      if (localStorage.getItem('jt.notified') === today) return;
      new Notification('Job follow-ups', { body: `${overdue.length} overdue, ${dueToday.length} due today` });
      localStorage.setItem('jt.notified', today);
    } catch {
      /* Some mobile browsers do not allow page notifications. The banner still works. */
    }
  }, [due.length, overdue.length, dueToday.length, today]);

  const move = (id, status) =>
    setJobs((list) => list.map((j) => (j.id === id && j.status !== status ? moveJob(j, status) : j)));

  const save = (job) => {
    setJobs((list) =>
      job.id ? list.map((j) => (j.id === job.id ? job : j)) : [...list, { ...job, id: newId() }],
    );
    setEditing(null);
  };

  const remove = (id) => {
    if (!window.confirm('Delete this application?')) return;
    setJobs((list) => list.filter((j) => j.id !== id));
    setEditing(null);
  };

  const exportData = () => {
    // The API key is deliberately left out of backups.
    const blob = new Blob([JSON.stringify({ jobs, resume }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `job-tracker-${today}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const importData = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.jobs)) throw new Error();
      if (!window.confirm(`Replace your current data with ${data.jobs.length} imported applications?`)) return;
      setJobs(data.jobs.map(normalizeJob));
      if (typeof data.resume === 'string') setResume(data.resume);
    } catch {
      window.alert('That file is not a valid backup.');
    }
  };

  return (
    <div className="app">
      <header>
        <h1>Job Application Tracker</h1>
        <nav>
          {[['board', 'Board'], ['stats', 'Stats'], ['settings', 'Settings']].map(([key, label]) => (
            <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </nav>
        <button className="primary" onClick={() => setEditing(blankJob())}>+ Add job</button>
      </header>

      {saveError && <p className="banner error">Your browser could not save data. Export a backup now.</p>}

      {due.length > 0 && (
        <div className="banner">
          <strong>{overdue.length} overdue, {dueToday.length} due today:</strong>
          {due.map((j) => (
            <button key={j.id} onClick={() => setEditing(j)}>
              {j.company || 'Unnamed'} ({j.followUp})
            </button>
          ))}
        </div>
      )}

      {tab === 'board' && (
        <>
          {jobs.length === 0 && (
            <p className="empty">
              No applications yet. Add your first job, or{' '}
              <button onClick={() => setJobs(sampleJobs())}>load sample data</button>
            </p>
          )}
          <Board jobs={jobs} today={today} onMove={move} onOpen={setEditing} />
        </>
      )}
      {tab === 'stats' && <Stats jobs={jobs} />}
      {tab === 'settings' && (
        <Settings settings={settings} setSettings={setSettings} resume={resume} setResume={setResume}>
          <h2>Backup</h2>
          <div className="row">
            <button onClick={exportData}>Export JSON</button>
            <button onClick={() => fileRef.current.click()}>Import JSON</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importData} />
          </div>
        </Settings>
      )}

      {editing && (
        <JobModal
          initial={editing}
          settings={settings}
          resume={resume}
          onSave={save}
          onDelete={remove}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
