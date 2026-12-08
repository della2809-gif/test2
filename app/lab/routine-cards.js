import { routines } from '../../lib/routines';

export function RoutineCard({ routine, current = false, cover = false, image }) {
  const name = cover ? <h1 className="routine-name">{routine.name}</h1> : <strong className="routine-name">{routine.name}</strong>;
  const content = <>
    {image && <img className="lab-routine-image" src={image.src} alt={cover ? image.alt : ''} loading={cover ? 'eager' : 'lazy'} />}
    <span className="routine-number">28 DAYS / {routine.number}</span>
    {name}
  </>;
  return cover ? <div className="routine-card routine-cover">{content}</div> :
    <a className="routine-card" href={`/lab/store/${routine.slug}`} aria-current={current ? 'page' : undefined}>{content}</a>;
}

export default function RoutineCards({ current, images }) {
  return <div className="routine-grid">{routines.map((routine) =>
    <RoutineCard key={routine.slug} routine={routine} current={current === routine.slug} image={images?.get(routine.slug)} />
  )}</div>;
}
