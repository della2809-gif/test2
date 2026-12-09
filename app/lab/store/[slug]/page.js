import { notFound } from 'next/navigation';
import { cache } from 'react';
import { labPublicClient, usanaLink } from '../../../../lib/lab';
import { routines } from '../../../../lib/routines';
import RoutineCards, { RoutineCard } from '../../routine-cards';
import StructuredData from '../../structured-data';
import { labBreadcrumbs, labMetadata, labUrl, labWebPage } from '../../../../lib/lab-seo';
import { articleSummary } from '../../../../lib/lab-writing';
import { postImage } from '../../../../lib/lab-post-images';
import { youtubeVideo } from '../../../../lib/lab-youtube.mjs';
import YoutubePlayer from '../../youtube-player';
import InlinePostImage from '../../inline-post-image';
import { bodySegments } from '../../../../lib/lab-inline-images.mjs';
import DetailActions from '../../detail-actions';

const getPublishedRoutinePost = cache(async (slug) => {
  const db = labPublicClient();
  if (!db) return null;
  const { data } = await db.from('lab_posts').select('title,body,checkout_url,image_path,image_alt,youtube_id')
    .eq('section', 'store').eq('published', true).eq('routine_slug', slug).maybeSingle();
  return data;
});

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const routine = routines.find((item) => item.slug === slug);
  if (!routine) notFound();
  const post = await getPublishedRoutinePost(slug);
  return labMetadata({ path: `/lab/store/${slug}`, title: post?.title ?? `${routine.name} · 28일 루틴프로그램`,
    description: post ? articleSummary(post.body) : routine.description,
    image: youtubeVideo(post?.youtube_id)?.thumbnail ?? postImage(post)?.src });
}

export default async function RoutineDetail({ params }) {
  const { slug } = await params;
  const routine = routines.find((item) => item.slug === slug);
  if (!routine) notFound();
  const db = labPublicClient();
  const [post, checkout] = await Promise.all([
    getPublishedRoutinePost(slug),
    db ? db.from('lab_routine_checkout').select('checkout_url').eq('slug', slug).maybeSingle() : null,
  ]);
  const checkoutUrl = usanaLink(post?.checkout_url) ?? usanaLink(checkout?.data?.checkout_url);
  const path = `/lab/store/${slug}`;
  const trail = [['28일 루틴프로그램', '/lab/store'], [routine.name, path]];
  const video = youtubeVideo(post?.youtube_id);
  const actions = <DetailActions url={labUrl(path)} title={post?.title ?? routine.name} />;
  return <article className="routine-section routine-detail">
    <StructuredData nodes={[
      labWebPage({ path, title: post?.title ?? routine.name, description: post ? articleSummary(post.body) : routine.description, trail }),
      labBreadcrumbs(path, trail),
    ]} />
    <a className="routine-back" href="/lab/store">← 프로그램 목록</a>
    <p className="routine-kicker">28일 루틴프로그램</p>
    <div className="routine-detail-grid" style={post ? { alignItems: 'start' } : undefined}>
      {video ? <RoutineCard routine={routine} cover image={postImage(post)} /> : <div>
        <RoutineCard routine={routine} cover image={postImage(post)} />{actions}
      </div>}
      <div className="routine-info">
        {post ? <><h2>{post.title}</h2><YoutubePlayer video={video} title={post.title} />
          {video && actions}
          {bodySegments(post.body).map((part) => part.path ? <InlinePostImage key={part.start} {...part} />
            : part.text.trim() && <p className="lab-copy" key={part.start}>{part.text.trim()}</p>)}</> : <>
        <h2>작은 실천으로 채우는 28일</h2>
        <p>{routine.description}</p>
        <h3>이렇게 실천해요</h3>
        <ol>{routine.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        </>}
        <div className="routine-notice">
          {checkoutUrl ? <a className="routine-purchase" href={checkoutUrl} target="_blank" rel="noopener noreferrer">프로그램 구매하기 ↗</a> :
            <button className="routine-purchase" type="button" disabled>프로그램 구매하기</button>}
          <p>{checkoutUrl ? '유사나 공식 사이트가 새 탭에서 열립니다.' : '유사나 구매 링크를 준비 중입니다.'}</p>
        </div>
      </div>
    </div>
    <div className="routine-related"><h2>28일 루틴프로그램</h2><RoutineCards current={slug} /></div>
  </article>;
}
