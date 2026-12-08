import { searchMaxLength } from '../../lib/lab-search.mjs';

export default function SearchForm({ query = '', header = false }) {
  return <form className={header ? 'lab-search-form lab-header-search' : 'lab-search-form lab-results-search'}
    action="/lab/search" method="get" role="search" aria-label={header ? '상단 사이트 검색' : '검색 결과 다시 검색'}>
    <input type="search" name="q" aria-label="제목 또는 본문 검색어" placeholder="제목·본문 검색"
      maxLength={searchMaxLength} defaultValue={query} enterKeyHint="search" required />
    <button type="submit">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" strokeLinecap="round" />
      </svg>
      검색
    </button>
  </form>;
}
