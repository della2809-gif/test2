import { notFound } from 'next/navigation';
import { cache } from 'react';
import { labPublicClient, labSession, sectionMedia } from '../../lib/lab';
import { articleBlocks, articleCoverImage, articleDate, articleImage, articleMinutes, articleSummary, previewArticles } from '../../lib/lab-articles';
import { labBlogPosting, labBreadcrumbs, labMetadata, labPostId, labPreviewId, labUrl, labWebPage, privateLabRobots, publicLabSections } from '../../lib/lab-seo';
import StructuredData from './structured-data';
import { postImage } from '../../lib/lab-post-images';
import { youtubeVideo } from '../../lib/lab-youtube.mjs';
import YoutubePlayer from './youtube-player';
import InlinePostImage from './inline-post-image';
import DetailActions from './detail-actions';

const getContent = cache(async (section, id) => {
  if (!labPostId.test(id)) notFound();
  const db = labPublicClient();
  const [{ data, error }, cover] = await Promise.all([
    db ? db.from('lab_posts').select('id,title,body,created_at,image_path,image_alt,youtube_id')
      .eq('id', id).eq('section', section).eq('published', true).maybeSingle() : {},
    sectionMedia(db, section),
  ]);
  if (error) throw new Error('Could not load the published article');
  const article = data ?? previewArticles(section).find((item) => item.id === id);
  if (!article) notFound();
  return { article, cover, image: articleImage(article, cover), isPreview: !data || labPreviewId.test(id) };
});

export async function contentMetadata(section, id) {
  const { article, image, isPreview } = await getContent(section, id);
  if (isPreview) return { title: article.title, robots: privateLabRobots };
  return labMetadata({
    path: `/lab/${section}/${article.id}`, title: article.title,
    description: articleSummary(article.body), image, type: section === 'articles' ? 'article' : 'website',
  });
}

export default async function ContentDetail({ params, section = 'articles' }) {
  const { id } = await params;
  const { article, cover, image, isPreview } = await getContent(section, id);
  const path = `/lab/${section}/${article.id}`;
  const description = articleSummary(article.body);
  const trail = [[publicLabSections[section].name, `/lab/${section}`], [article.title, path]];
  const seo = { path, title: article.title, description, image, trail };

  const blocks = articleBlocks(article.body);
  const headings = blocks.filter((block) => block.heading);
  const video = youtubeVideo(article.youtube_id);
  const uploaded = postImage(article);
  const displayImage = uploaded?.src ?? (video ? null : articleCoverImage(article, cover));
  const session = section === 'articles' && !isPreview ? await labSession() : null;
  const saved = session ? await session.supabase.from('lab_article_bookmarks').select('post_id')
    .eq('user_id', session.user.id).eq('post_id', article.id).maybeSingle() : null;
  const actions = !isPreview && <DetailActions url={labUrl(path)} title={article.title}
    bookmark={section === 'articles' ? { id: article.id, member: Boolean(session), saved: Boolean(saved?.data) } : null} />;
  return <div className="lab-earth lab-article-detail">
    {!isPreview && <StructuredData nodes={[
      labWebPage(seo), labBreadcrumbs(path, trail),
      ...(section === 'articles' ? [labBlogPosting(seo)] : []),
    ]} />}
    <a className="earth-back" href={`/lab/${section}`}>← {section === 'challenges' ? '챌린지' : '아티클'} 목록</a>
    <div className="lab-article-detail-head">
      <span className="lab-article-tag">{section === 'challenges' ? '챌린지' : '아티클'}</span>
      <h1>{article.title}</h1>
      <p className="lab-article-byline"><time dateTime={article.created_at}>{articleDate(article.created_at)}</time><span>약 {articleMinutes(article.body)}분 읽기</span></p>
    </div>
    {displayImage && <img className="lab-article-detail-image" src={displayImage} alt={uploaded?.alt ?? ''} />}
    {!video && <div className="lab-cover-actions">{actions}</div>}
    <div className={headings.length ? 'lab-article-reading with-toc' : 'lab-article-reading'}>
      {headings.length > 0 && <nav aria-label="글 목차" className="lab-article-toc"><h2>목차</h2>
        <ol>{headings.map(({ id: headingId, heading }) => <li key={headingId}><a href={`#${headingId}`}>{heading}</a></li>)}</ol>
      </nav>}
      <article className="lab-article-prose">
        <aside className="lab-article-summary"><h2>한눈에 보기</h2><p>{description}</p></aside>
        <YoutubePlayer video={video} title={article.title} />
        {video && actions}
        {blocks.map((block) => block.heading
          ? <h2 key={block.id} id={block.id}>{block.heading}</h2>
          : block.image ? <InlinePostImage key={block.id} {...block.image} /> : <p key={block.id}>{block.text}</p>)}
      </article>
    </div>
  </div>;
}
