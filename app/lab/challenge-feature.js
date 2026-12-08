import { articleSummary } from '../../lib/lab-articles';
import SectionCover from './section-cover';
import { postImage } from '../../lib/lab-post-images';
import { youtubeVideo } from '../../lib/lab-youtube.mjs';

export default function ChallengeFeature({ posts, cover }) {
  const [lead, ...more] = posts;
  const image = postImage(lead);
  const youtube = youtubeVideo(lead?.youtube_id);
  const sectionVideo = !youtube && !image && cover && /\.(mp4|webm)$/.test(cover.object_path);
  const next = more.slice(0, 2);
  const leadUrl = lead ? `/lab/challenges/${lead.id}` : '/lab/challenges';
  return <section id="homepage-challenges" className="lab-campaign" aria-labelledby="campaign-title">
    <div className="lab-campaign-head">
      <h2 id="campaign-title">작은 실천,<br />함께 시작해요.</h2>
      <p>28데이즈랩 챌린지에서 오늘 해볼 행동을 하나 골라 보세요.</p>
    </div>
    <div className="lab-campaign-grid">
      <article className="lab-campaign-lead">
        {sectionVideo ? <SectionCover media={cover} /> : <img src={youtube?.thumbnail ?? image?.src ?? cover?.url ?? '/assets/images/1f0973976e8e8.png'}
          alt={youtube ? '' : image?.alt ?? cover?.alt_text ?? ''} loading="lazy" />}
        {youtube && <span className="lab-video-badge">▶ 영상</span>}
        <div className="lab-campaign-lead-copy">
          <h3>{lead?.title ?? '28데이즈랩 챌린지'}</h3>
          <a className="lab-campaign-button" href={leadUrl}>{lead ? '챌린지 자세히 보기' : '챌린지 둘러보기'} ↗</a>
        </div>
      </article>
      <div className="lab-campaign-side">
        {next.length ? next.map((post) => <a key={post.id} className="lab-campaign-tile" href={`/lab/challenges/${post.id}`}>
          <h3>{post.title}</h3><p>{articleSummary(post.body)}</p><span aria-hidden="true">↗</span>
        </a>) : <div className="lab-campaign-tile"><h3>{lead ? '챌린지 안내' : '공개 예정'}</h3><p>{lead ? articleSummary(lead.body) : '공개되는 챌린지를 이곳에서 확인할 수 있습니다.'}</p></div>}
        <div className="lab-campaign-all">
          <h3>모든 챌린지</h3>
          <a className="lab-campaign-button" href="/lab/challenges">전체 목록 보기 ↗</a>
        </div>
      </div>
    </div>
  </section>;
}
