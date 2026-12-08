import { labPublicClient, sectionMedia, sections } from '../../lib/lab';
import ArticleCards from './article-cards';
import ChallengeFeature from './challenge-feature';
import RoutineCards from './routine-cards';
import { previewArticles } from '../../lib/lab-articles';
import { labHomeDescription, labHomeGraph, labHomeTitle, labMetadata } from '../../lib/lab-seo';
import StructuredData from './structured-data';
import { labHomePath } from '../../lib/lab-host.mjs';
import { routineImages } from '../../lib/lab-routine-images';

export const metadata = labMetadata({ path: labHomePath, title: labHomeTitle, description: labHomeDescription });

function LabNews() {
  const url = process.env.LAB_KAKAO_CHANNEL_URL?.trim();
  const channel = /^https:\/\/pf\.kakao\.com\/_[A-Za-z0-9]+(?:\/friend)?\/?$/.test(url ?? '') ? url : null;
  return <section className="lab-news" aria-labelledby="lab-news-title">
    <div>
      <p className="lab-news-kicker">28DAYSLAB NEWS</p>
      <h2 id="lab-news-title">28데이즈랩 소식을<br />카카오톡으로 받아보세요.</h2>
    </div>
    <div className="lab-news-action">
      {channel ? <a className="lab-news-cta" href={channel}>카카오톡으로 소식 받기 ↗</a> :
        <button className="lab-news-cta" type="button" disabled>카카오톡으로 소식 받기</button>}
      <p>{channel ? '카카오톡에서 28데이즈랩 채널을 추가하면 새 아티클과 챌린지 소식을 받을 수 있어요.' : '카카오톡 채널 연결을 준비 중입니다.'}</p>
    </div>
  </section>;
}

export default async function LabHome() {
  const db = labPublicClient();
  const { data } = db ? await db.from('lab_menu').select('label,section').eq('visible', true).order('position').order('id') : {};
  const links = data ?? Array.from(sections, ([section, label]) => ({ section, label }));
  const article = links.find((item) => item.section === 'articles');
  const challenge = links.find((item) => item.section === 'challenges');
  const store = links.find((item) => item.section === 'store');
  const [[{ data: latest, error: articleError }, cover], [{ data: campaigns }, challengeCover], storeImages] = await Promise.all([
    article && db ? Promise.all([
      db.from('lab_posts').select('id,title,body,created_at,image_path,image_alt,youtube_id').eq('section', 'articles').eq('published', true)
        .order('created_at', { ascending: false }).order('id').limit(3),
      sectionMedia(db, 'articles'),
    ]) : [{}, null],
    challenge && db ? Promise.all([
      db.from('lab_posts').select('id,title,body,created_at,image_path,image_alt,youtube_id').eq('section', 'challenges').eq('published', true)
        .order('created_at', { ascending: false }).order('id').limit(3),
      sectionMedia(db, 'challenges'),
    ]) : [{}, null],
    store ? routineImages(db) : null,
  ]);
  return <div className="lab-earth lab-home">
    <StructuredData nodes={labHomeGraph()} />
    <div className="earth-top">28데이즈랩 · 매일의 작은 실천</div>
    <section className="earth-hero">
      <div>
        <h1>28데이즈랩은<br />작은 실천을 <span>함께합니다.</span></h1>
        <p>아티클로 새로운 관점을 읽고, 챌린지로 실천하고, 마이노트에 나만의 변화를 기록하세요.</p>
        <div className="earth-actions">
          {article && <a href="/lab/articles">{article.label} 보기 ↗</a>}
          {challenge && <a className="earth-outline" href="/lab/challenges">{challenge.label} 보기</a>}
        </div>
      </div>
      <div className="earth-visual">
        <img src="/assets/images/9b4b2a90d9b65.png" alt="함께 야외 활동을 하는 사람들" />
        <span aria-hidden="true">28DAYS<br />LAB</span>
      </div>
    </section>
    <div className="earth-strip" aria-hidden="true">SMALL ACTION <b>✦</b> EVERY DAY <b>✦</b> 28DAYSLAB</div>
    {article && <section className="earth-links lab-articles-home">
      <div className="lab-article-section-title"><h2>새로운 아티클</h2><a href="/lab/articles">전체 아티클 ↗</a></div>
      {articleError ? <p role="alert">아티클을 불러오지 못했습니다.</p> : <ArticleCards articles={latest?.length ? latest : previewArticles()} cover={cover} featured />}
    </section>}
    {challenge && <ChallengeFeature posts={campaigns?.length ? campaigns : previewArticles('challenges')} cover={challengeCover} />}
    {store && <section className="routine-section" aria-labelledby="lab-routines">
      <div className="routine-heading"><h2 id="lab-routines">28일 루틴프로그램</h2></div>
      <RoutineCards images={storeImages} />
      <div className="routine-more"><a href="/lab/store">전체 프로그램 ↗</a></div>
    </section>}
    <LabNews />
  </div>;
}
