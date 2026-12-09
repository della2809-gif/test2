'use client';

import { useActionState, useState } from 'react';
import { setArticleBookmark } from './actions';

function Icon({ name, filled = false }) {
  return <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {name === 'share' ? <path d="M13 5v4c-6 0-9 3-10 9 2-3 5-4 10-4v4l7-6.5z" /> : <path d="M6 5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15l-6-4-6 4z" />}
  </svg>;
}

export function ArticleBookmark({ id, saved, removeOnly = false }) {
  const [state, action, pending] = useActionState(setArticleBookmark, null);
  const active = state?.saved ?? saved;
  return <form className="lab-bookmark-form" action={action}>
    <input type="hidden" name="post_id" value={id} />
    <input type="hidden" name="intent" value={active || removeOnly ? 'remove' : 'save'} />
    <button className="lab-icon-action" aria-pressed={removeOnly ? undefined : active} disabled={pending}>
      <Icon name="bookmark" filled={active} />{removeOnly ? '저장 해제' : '저장'}
    </button>
    {state?.message && <span className="lab-action-status" role="status">{state.message}</span>}
  </form>;
}

export default function DetailActions({ url, title, bookmark }) {
  const [status, setStatus] = useState('');
  const [manual, setManual] = useState(false);
  async function share() {
    setStatus('');
    setManual(false);
    if (typeof navigator.share === 'function') {
      try { await navigator.share({ title, url }); return; }
      catch (error) { if (error.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus('링크를 복사했어요.');
    } catch {
      setManual(true);
      setStatus('아래 링크를 선택해 복사해 주세요.');
    }
  }
  return <div className="lab-detail-actions">
    <button className="lab-icon-action" type="button" onClick={share}><Icon name="share" />공유</button>
    {bookmark && (bookmark.member ? <ArticleBookmark id={bookmark.id} saved={bookmark.saved} />
      : <a className="lab-icon-action" href={`/lab/login?article=${bookmark.id}`}><Icon name="bookmark" />저장</a>)}
    {status && <span className="lab-action-status" role="status">{status}</span>}
    {manual && <input className="lab-share-url" aria-label="복사할 공유 링크" value={url} readOnly onFocus={(event) => event.target.select()} />}
  </div>;
}
