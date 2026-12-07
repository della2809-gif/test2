import { routines } from '../../lib/routines';

export function RoutineCard({ routine, current = false, cover = false }) {
  const name = cover ? <h1 className="routine-name">{routine.name}</h1> : <strong className="routine-name">{routine.name}</strong>;
  const content = <>
    <span className="routine-number">28 DAYS / {routine.number}</span>
    {name}
  </>;
  return cover ? <div className="routine-card routine-cover">{content}</div> :
    <a className="routine-card" href={`/lab/store/${routine.slug}`} aria-current={current ? 'page' : undefined}>{content}</a>;
}

export default function RoutineCards({ current }) {
  return <div className="routine-grid">{routines.map((routine) =>
    <RoutineCard key={routine.slug} routine={routine} current={current === routine.slug} />
  )}</div>;
}
