import { articleDate, articleImage, articleMinutes, articleSummary } from '../../lib/lab-articles';
import { youtubeVideo } from '../../lib/lab-youtube.mjs';

export default function ArticleCards({ articles, cover, featured = false, section = 'articles', label = '아티클' }) {
  if (!articles.length) return <p className="lab-panel">아직 공개된 {label} 콘텐츠가 없습니다.</p>;
  return <div className={featured ? 'lab-article-featured' : 'lab-article-list'}>
    {articles.map((article, index) => <article key={article.id}>
      <a href={`/lab/${section}/${article.id}`} className="lab-article-link">
        <div className={`lab-article-thumb tone-${index % 3}`}>
          <img src={articleImage(article, !featured || index === 0 ? cover : null)} alt="" loading="lazy" />
          {youtubeVideo(article.youtube_id) && <span className="lab-video-badge">▶ 영상</span>}
        </div>
        <div className="lab-article-info">
          <span className="lab-article-tag">{featured && index === 0 ? `최신 ${label}` : label}</span>
          <h3>{article.title}</h3>
          <p>{articleSummary(article.body)}</p>
          <div className="lab-article-meta">
            {featured ? <span>약 {articleMinutes(article.body)}분</span> : <time dateTime={article.created_at}>{articleDate(article.created_at)}</time>}
            <span aria-hidden="true">↗</span>
          </div>
        </div>
      </a>
    </article>)}
  </div>;
}
