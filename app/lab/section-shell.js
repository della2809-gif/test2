import SectionCover from './section-cover';
import { headers } from 'next/headers';
import { labHomeHref } from '../../lib/lab-host.mjs';

export default async function SectionShell({ title, description, cover, strip, className, children }) {
  const home = labHomeHref((await headers()).get('host'));
  return <div className={`lab-earth earth-section${className ? ` ${className}` : ''}`}>
    <div className="earth-top">28데이즈랩 · 매일의 작은 실천</div>
    <section className={`earth-section-head${cover ? ' has-cover' : ''}`}>
      <div>
        <a className="earth-back" href={home}>← 28데이즈랩 홈</a>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <SectionCover media={cover} />
    </section>
    <div className="earth-strip" aria-hidden="true">
      {strip ?? <>SMALL ACTION <b>✦</b> EVERY DAY <b>✦</b> 28DAYSLAB</>}
    </div>
    <div className="earth-section-content">{children}</div>
  </div>;
}
