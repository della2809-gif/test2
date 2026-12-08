import { labPublicClient, labVisibleMenu } from '../../../lib/lab';
import { labPostId, publicLabSections } from '../../../lib/lab-seo';
import { labHomePath } from '../../../lib/lab-host.mjs';
import { highlightedParts, postSearchFilter, searchExcerpt, searchInput, searchPageLimit, searchPageSize } from '../../../lib/lab-search.mjs';
import { routines } from '../../../lib/routines';
import SearchForm from '../search-form';

export const metadata = { title: '콘텐츠 검색 | 28데이즈랩', robots: { index: false, follow: true } };
const routineSlugs = routines.map(({ slug }) => slug);
const searchUrl = (query, page) => '/lab/search?' + new URLSearchParams({ q: query, ...(page > 1 && { page: String(page) }) });

function Highlight({ value, terms }) {
  return highlightedParts(value, terms).map((part) => part.match ? <mark key={part.index}>{part.value}</mark> : part.value);
}

function resultPath(post) {
  if (post.section === 'store') return routineSlugs.includes(post.routine_slug) ? '/lab/store/' + post.routine_slug : null;
  if (['articles', 'challenges'].includes(post.section) && labPostId.test(post.id)) return `/lab/${post.section}/${post.id}`;
  return null;
}

export default async function LabSearch({ searchParams }) {
  const params = await searchParams;
  const { query, terms } = searchInput(params.q);
  const page = typeof params.page === 'string' && /^\d{1,3}$/.test(params.page)
    ? Math.max(1, Math.min(Number(params.page), searchPageLimit)) : 1;
  const offset = (page - 1) * searchPageSize;
  let matches = [];
  let failed = false;
  let hasNext = false;
  if (terms.length) {
    const db = labPublicClient();
    const menu = await labVisibleMenu();
    const available = (menu ?? []).map(({ section }) => section).filter((section) => Object.hasOwn(publicLabSections, section));
    failed = !db || !menu;
    if (db && available.length) {
      const { data, error } = await db.from('lab_posts').select('id,section,title,body,routine_slug')
        .eq('published', true).in('section', available).or(postSearchFilter(terms, routineSlugs))
        .order('created_at', { ascending: false }).order('id').range(offset, offset + searchPageSize)
        .abortSignal(AbortSignal.timeout(5000));
      failed = Boolean(error);
      hasNext = (data?.length ?? 0) > searchPageSize && page < searchPageLimit;
      matches = (data ?? []).slice(0, searchPageSize).flatMap((post) => {
        const href = resultPath(post);
        return href ? [{ ...post, href }] : [];
      });
    }
  }
  return <div className="lab-earth lab-search-page">
    <a className="earth-back" href={labHomePath}>← 28데이즈랩 홈</a>
    <h1>콘텐츠 검색</h1>
    <p>공개된 아티클, 챌린지, 28일 루틴프로그램의 제목과 본문을 찾아보세요.</p>
    <SearchForm query={query} />
    {!query ? null : !terms.length ? <p className="lab-panel">글자나 숫자가 포함된 검색어를 여섯 단어 이내로 입력해 주세요.</p>
      : failed ? <p className="lab-panel" role="alert">검색 결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
      : !matches.length ? <p className="lab-panel">‘{query}’ 검색 결과가 없어요. 더 짧은 단어나 다른 표현으로 검색해 보세요.</p>
      : <section aria-labelledby="lab-results-title">
        <h2 id="lab-results-title">‘{query}’ 검색 결과</h2>
        <ul className="lab-search-results">{matches.map((post) => <li key={post.id}>
          <a href={post.href}>
            <span className="lab-article-tag">{publicLabSections[post.section].name}</span>
            <h3><Highlight value={post.title} terms={terms} /></h3>
            <p><Highlight value={searchExcerpt(post.body, terms)} terms={terms} /></p>
          </a>
        </li>)}</ul>
      </section>}
    {terms.length > 0 && !failed && (page > 1 || hasNext) && <nav aria-label="검색 결과 페이지" className="lab-search-pages">
      {page > 1 && <a href={searchUrl(query, page - 1)}>← 이전</a>}
      <span>{page} 페이지</span>
      {hasNext && <a href={searchUrl(query, page + 1)}>다음 →</a>}
    </nav>}
  </div>;
}
