export const COLUMNS = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];

// Furthest pipeline stage a job has reached. Rejected is an outcome, not a stage.
const RANK = { Wishlist: 0, Applied: 1, Interview: 2, Offer: 3 };

const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function blankJob(status = 'Wishlist') {
  return {
    id: '', company: '', role: '', salary: '', link: '', notes: '', followUp: '',
    appliedAt: '', status, reached: 0, jd: '', score: null, draft: '',
  };
}

/** Move a job to a column, keeping the applied date and furthest stage up to date. */
export function moveJob(job, status, today = todayISO()) {
  // A rejection implies you had at least applied.
  const rank = status === 'Rejected' ? 1 : RANK[status];
  // Moving back to Wishlist means "not applied", so history is reset.
  if (status === 'Wishlist') return { ...job, status, reached: 0, appliedAt: '' };
  return {
    ...job,
    status,
    reached: Math.max(job.reached || 0, rank),
    appliedAt: job.appliedAt || today,
  };
}

/** Clean up any stored or imported object so the UI can trust it. */
export function normalizeJob(raw) {
  const base = blankJob();
  const job = { ...base };
  for (const key of ['id', 'company', 'role', 'salary', 'link', 'notes', 'jd', 'draft']) {
    if (typeof raw?.[key] === 'string') job[key] = raw[key];
  }
  for (const key of ['followUp', 'appliedAt']) {
    if (typeof raw?.[key] === 'string' && isDate(raw[key])) job[key] = raw[key];
  }
  job.id = job.id || newId();
  job.status = COLUMNS.includes(raw?.status) ? raw.status : 'Wishlist';
  job.score = Number.isFinite(raw?.score) ? raw.score : null;
  const stored = Number.isInteger(raw?.reached) ? Math.min(3, Math.max(0, raw.reached)) : 0;
  const rank = job.status === 'Rejected' ? 1 : RANK[job.status];
  job.reached = job.status === 'Wishlist' ? 0 : Math.max(stored, rank);
  return job;
}

export function safeUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : '';
  } catch {
    return '';
  }
}

/** 'overdue' | 'today' | '' . Rejected cards never nag. */
export function followUpState(job, today = todayISO()) {
  if (!job.followUp || job.status === 'Rejected') return '';
  if (job.followUp < today) return 'overdue';
  return job.followUp === today ? 'today' : '';
}

function mondayOf(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export function weeklyApplications(jobs, weeks = 8, now = new Date()) {
  const start = mondayOf(now);
  const buckets = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(start);
    d.setDate(d.getDate() - i * 7);
    buckets.push({
      key: toISO(d),
      week: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      count: 0,
    });
  }
  for (const job of jobs) {
    if (!job.appliedAt || job.reached < 1) continue;
    const key = toISO(mondayOf(new Date(`${job.appliedAt}T00:00:00`)));
    const bucket = buckets.find((b) => b.key === key);
    if (bucket) bucket.count += 1;
  }
  return buckets;
}

export function summary(jobs) {
  const at = (n) => jobs.filter((j) => j.reached >= n).length;
  const applied = at(1);
  const interviewed = at(2);
  const offers = at(3);
  const pct = (n) => (applied ? Math.round((n / applied) * 100) : 0);
  return {
    total: jobs.length,
    applied,
    interviewed,
    offers,
    interviewRate: pct(interviewed),
    offerRate: pct(offers),
    funnel: [
      { name: 'Applied', value: applied },
      { name: 'Interview', value: interviewed },
      { name: 'Offer', value: offers },
    ],
  };
}

export function sampleJobs(now = new Date()) {
  const day = (offset) => {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    return toISO(d);
  };
  const rows = [
    ['Sample Co A', 'Data Analyst', 'Wishlist', 0, '', ''],
    ['Sample Co B', 'Junior Data Analyst', 'Applied', 1, day(-3), day(-1)],
    ['Sample Co C', 'Business Analyst', 'Interview', 2, day(-12), day(2)],
    ['Sample Co D', 'Reporting Analyst', 'Offer', 3, day(-30), ''],
    ['Sample Co E', 'MIS Analyst', 'Rejected', 1, day(-20), ''],
  ];
  return rows.map(([company, role, status, reached, appliedAt, followUp]) =>
    normalizeJob({ company, role, status, reached, appliedAt, followUp, notes: 'Sample data' }),
  );
}
