import { useEffect, useRef, useState } from 'react';
import { COLUMNS, moveJob } from '../lib/jobs.js';
import { analyzeJob, writeDraft } from '../lib/llm.js';

export default function JobModal({ initial, settings, resume, onSave, onDelete, onClose }) {
  const [job, setJob] = useState(initial);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const dialog = useRef(null);

  // Native dialog gives focus trapping and Escape handling.
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

  const set = (key) => (e) => setJob((j) => ({ ...j, [key]: e.target.value }));

  const close = () => {
    if (JSON.stringify(job) !== JSON.stringify(initial) && !window.confirm('Discard unsaved changes?')) return;
    onClose();
  };

  const run = async (label, fn) => {
    setBusy(label);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  };

  const analyze = () =>
    run('analyze', async () => {
      const result = await analyzeJob(settings, job.jd, resume);
      setAnalysis(result);
      // Fill empty fields only, so typed values are never overwritten.
      setJob((j) => ({
        ...j,
        company: j.company || result.company,
        role: j.role || result.role,
        salary: j.salary || result.salary,
        score: result.score,
      }));
    });

  const draft = (kind) =>
    run(kind, async () => {
      const text = await writeDraft(settings, kind, job, resume);
      setJob((j) => ({ ...j, draft: text }));
    });

  const submit = (e) => {
    e.preventDefault();
    onSave(job);
  };

  return (
    <dialog ref={dialog} onCancel={(e) => { e.preventDefault(); close(); }}>
      <form onSubmit={submit}>
        <h2>{job.id ? 'Edit application' : 'New application'}</h2>

        <fieldset>
          <legend>AI assistant</legend>
          <label>Job description
            <textarea rows="6" value={job.jd}
              onChange={(e) => { setAnalysis(null); setJob((j) => ({ ...j, jd: e.target.value, score: null })); }} />
          </label>
          {!resume && <p className="hint">Add your resume in Settings to get a match score and better drafts.</p>}
          <button type="button" disabled={!!busy || !job.jd.trim()} onClick={analyze}>
            {busy === 'analyze' ? 'Analyzing…' : 'Extract and score'}
          </button>
          {job.score !== null && <p className="score">Resume match: {job.score}/100 (AI estimate)</p>}
          {analysis && (
            <div className="analysis">
              <p>{analysis.summary}</p>
              {analysis.matched.length > 0 && <p><b>Matched:</b> {analysis.matched.join(', ')}</p>}
              {analysis.missing.length > 0 && <p><b>Not shown in resume:</b> {analysis.missing.join(', ')}</p>}
            </div>
          )}
        </fieldset>

        <div className="grid">
          <label>Company<input required value={job.company} onChange={set('company')} /></label>
          <label>Role<input required value={job.role} onChange={set('role')} /></label>
          <label>Salary<input value={job.salary} onChange={set('salary')} /></label>
          <label>Link<input type="url" placeholder="https://" value={job.link} onChange={set('link')} /></label>
          <label>Status
            <select value={job.status} onChange={(e) => {
              const status = e.target.value;
              // Recalculate from the saved version so a mis-click does not inflate stats.
              setJob((j) => {
                const { reached, appliedAt } = moveJob(initial, status);
                return { ...j, status, reached, appliedAt: status === 'Wishlist' ? '' : j.appliedAt || appliedAt };
              });
            }}>
              {COLUMNS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>Follow-up date<input type="date" value={job.followUp} onChange={set('followUp')} /></label>
          {job.status !== 'Wishlist' && (
            <label>Applied on<input type="date" value={job.appliedAt} onChange={set('appliedAt')} /></label>
          )}
        </div>
        <label>Notes<textarea rows="3" value={job.notes} onChange={set('notes')} /></label>

        <div className="row">
          <button type="button" disabled={!!busy || !job.company || !job.role} onClick={() => draft('cover')}>
            {busy === 'cover' ? 'Writing…' : 'Draft cover letter'}
          </button>
          <button type="button" disabled={!!busy || !job.company || !job.role} onClick={() => draft('followup')}>
            {busy === 'followup' ? 'Writing…' : 'Draft follow-up email'}
          </button>
        </div>
        {job.draft && (
          <label>Draft (check every fact before sending)
            <textarea rows="10" value={job.draft} onChange={set('draft')} />
            <button type="button" onClick={() =>
              navigator.clipboard.writeText(job.draft).catch(() => setError('Copy failed. Select the text and copy it.'))
            }>Copy</button>
          </label>
        )}
        {error && <p className="banner error" role="alert">{error}</p>}

        <div className="row end">
          {job.id && <button type="button" className="danger" onClick={() => onDelete(job.id)}>Delete</button>}
          <button type="button" onClick={close}>Cancel</button>
          <button type="submit" className="primary" disabled={!!busy}>Save</button>
        </div>
      </form>
    </dialog>
  );
}
