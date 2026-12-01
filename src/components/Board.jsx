import { useState } from 'react';
import {
  DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor,
  closestCorners, useDraggable, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core';
import { COLUMNS, followUpState, safeUrl } from '../lib/jobs.js';

function CardBody({ job, today }) {
  const state = followUpState(job, today);
  return (
    <>
      <strong>{job.company || 'Unnamed company'}</strong>
      <span>{job.role}</span>
      {job.salary && <small>{job.salary}</small>}
      {job.notes && <small className="notes">{job.notes}</small>}
      {job.followUp && (
        <small className={`due ${state}`}>
          {state === 'overdue' ? 'Overdue: ' : state === 'today' ? 'Due today: ' : 'Follow up: '}
          {job.followUp}
        </small>
      )}
      {job.score !== null && <small className="score">Resume match: {job.score}/100</small>}
    </>
  );
}

function Card({ job, today, onOpen }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: job.id });
  const link = safeUrl(job.link);
  return (
    <article ref={setNodeRef} className={`card ${followUpState(job, today)} ${isDragging ? 'dragging' : ''}`}>
      <button className="handle" aria-label={`Drag ${job.company || 'job'}`} {...listeners} {...attributes}>
        ⠿
      </button>
      <CardBody job={job} today={today} />
      <div className="row">
        <button onClick={() => onOpen(job)}>Open</button>
        {link && <a href={link} target="_blank" rel="noopener noreferrer">Job link ↗</a>}
      </div>
    </article>
  );
}

function Column({ name, jobs, today, onOpen }) {
  const { setNodeRef, isOver } = useDroppable({ id: name });
  // Earliest follow-up first; cards without one go last.
  const sorted = [...jobs].sort((a, b) => (a.followUp || '9999').localeCompare(b.followUp || '9999'));
  return (
    <section ref={setNodeRef} className={`column ${isOver ? 'over' : ''}`}>
      <h2>{name} <span>{jobs.length}</span></h2>
      {sorted.map((job) => (
        <Card key={job.id} job={job} today={today} onOpen={onOpen} />
      ))}
    </section>
  );
}

export default function Board({ jobs, today, onMove, onOpen }) {
  const [activeId, setActiveId] = useState(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const active = jobs.find((j) => j.id === activeId);
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={({ active }) => setActiveId(active.id)}
      onDragCancel={() => setActiveId(null)}
      onDragEnd={({ active, over }) => {
        setActiveId(null);
        if (over) onMove(active.id, over.id);
      }}
    >
      <main className="board">
        {COLUMNS.map((name) => (
          <Column key={name} name={name} today={today} onOpen={onOpen} jobs={jobs.filter((j) => j.status === name)} />
        ))}
      </main>
      <DragOverlay>
        {active && <article className="card overlay"><CardBody job={active} today={today} /></article>}
      </DragOverlay>
    </DndContext>
  );
}
