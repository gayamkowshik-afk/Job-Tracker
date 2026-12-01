import {
  Bar, BarChart, CartesianGrid, Funnel, FunnelChart, LabelList,
  Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { summary, weeklyApplications } from '../lib/jobs.js';

const SHADES = ['#1d4ed8', '#3b82f6', '#60a5fa'];

export default function Stats({ jobs }) {
  const s = summary(jobs);
  const tiles = [
    ['Tracked', s.total], ['Applied', s.applied], ['Interview rate', `${s.interviewRate}%`],
    ['Offers', s.offers], ['Offer rate', `${s.offerRate}%`],
  ];
  // Zero-width funnel slices overlap their labels, so draw only reached stages.
  const funnel = s.funnel.filter((f) => f.value > 0);
  return (
    <main className="stats">
      <div className="tiles">
        {tiles.map(([label, value]) => (
          <div key={label} className="tile"><span>{label}</span><strong>{value}</strong></div>
        ))}
      </div>
      <section className="panel">
        <h2>Applications per week (last 8 weeks)</h2>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={weeklyApplications(jobs)}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="week" />
            <YAxis allowDecimals={false} width={32} />
            <Tooltip />
            <Bar dataKey="count" name="Applications" fill="#2563eb" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </section>
      <section className="panel">
        <h2>Funnel</h2>
        <p className="hint">{s.funnel.map((f) => `${f.name}: ${f.value}`).join(' → ')}</p>
        {funnel.length === 0 ? <p>Move a job to Applied to see your funnel.</p> : (
          <ResponsiveContainer width="100%" height={280}>
            <FunnelChart margin={{ right: 90 }}>
              <Tooltip />
              <Funnel dataKey="value" data={funnel} lastShapeType="rectangle" isAnimationActive={false}>
                {funnel.map((f, i) => <Cell key={f.name} fill={SHADES[i]} />)}
                <LabelList position="right" dataKey="name" fill="#334155" stroke="none" />
              </Funnel>
            </FunnelChart>
          </ResponsiveContainer>
        )}
      </section>
    </main>
  );
}
