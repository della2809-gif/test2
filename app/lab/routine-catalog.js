import { routines } from '../../lib/routines';
import SectionShell from './section-shell';

const cardStyles = {
  sleep: { label: '수면' },
  meal: { label: '식습관', image: '/assets/images/bcd59dc5ea004.png' },
  gut: { label: '장·위', image: '/assets/images/c0911975218db.png' },
  rest: { label: '회복' },
};

export default function RoutineCatalog({ cover, images, children }) {
  return <SectionShell
    title="28일 프로그램"
    description="나에게 맞는 프로그램으로 일상을 바꿔보세요."
    cover={cover}
    className="lab-store-catalog"
    strip={<>28DaysFit Program <b>✦</b> EVERY DAY <b>✦</b> CHANGE YOUR BODY</>}
  >
    {children}
    <section className="lab-article-list lab-store-programs" aria-label="28일 프로그램 목록">
      {routines.map((routine) => {
        const { label, image } = cardStyles[routine.slug];
        const media = images?.get(routine.slug);
        const chosenImage = media?.src ?? image;
        return <article className="lab-store-program" key={routine.slug}>
          <a className="lab-article-link" href={`/lab/store/${routine.slug}`}>
            <div className={`lab-article-thumb lab-program-thumb lab-program-thumb-${routine.slug}`}>
              {chosenImage && <img src={chosenImage} alt="" loading="lazy" />}
              {media?.isVideo && <span className="lab-video-badge">▶ 영상</span>}
            </div>
            <div className="lab-article-info">
              <span className="lab-article-tag">{label}</span>
              <h2>{routine.name} 프로그램</h2>
              <p>{routine.description}</p>
            </div>
            <span className="lab-program-arrow" aria-hidden="true">↗</span>
          </a>
        </article>;
      })}
    </section>
  </SectionShell>;
}
