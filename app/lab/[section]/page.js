import { notFound, redirect } from 'next/navigation';
import { labAdmin, labPublicClient, labSession, sections, usanaLink } from '../../../lib/lab';
import { deleteNote, labSignOut, saveNote } from '../actions';

async function Notes({ result }) {
  const session = await labSession();
  if (!session) redirect('/lab/login');
  const [{ data, error }, role] = await Promise.all([
    session.supabase.from('lab_notes').select('id,body,created_at').eq('user_id', session.user.id).order('created_at', { ascending: false }),
    labAdmin(session),
  ]);
  return <section>
    <h1>마이노트</h1><p>나만 볼 수 있는 기록을 남겨 보세요.</p>
    {role === 'admin' && <p><a href="/lab/admin">관리자 열기</a></p>}
    {result && <p role="status">{result === 'saved' ? '노트를 저장했습니다.' : result === 'deleted' ? '노트를 삭제했습니다.' : '요청을 완료하지 못했습니다.'}</p>}
    {error ? <p role="alert">노트를 불러오지 못했습니다.</p> : <>
      <form className="lab-panel" action={saveNote}>
        <label>새 노트<textarea name="body" rows={4} maxLength={4000} required /></label><button>노트 저장</button>
      </form>
      {data.map(({ id, body }) => <article key={id} className="lab-panel">
        <form action={saveNote}><input type="hidden" name="id" value={id} />
          <label>기록<textarea name="body" defaultValue={body} rows={4} maxLength={4000} required /></label><button>수정 저장</button>
        </form>
        <details><summary>삭제하기</summary><form action={deleteNote}><input type="hidden" name="id" value={id} /><button className="lab-secondary">노트 삭제 확인</button></form></details>
      </article>)}
    </>}
    <form action={labSignOut}><button className="lab-secondary">로그아웃</button></form>
  </section>;
}

export default async function Section({ params, searchParams }) {
  const { section } = await params;
  if (!sections.has(section)) notFound();
  if (section === 'notes') return <Notes result={(await searchParams).result} />;
  const db = labPublicClient();
  const { data, error } = db ? await db.from('lab_posts').select('id,title,body,checkout_url')
    .eq('section', section).eq('published', true).order('created_at', { ascending: false }) : {};
  return <section><h1>{sections.get(section)}</h1>
    {section === 'store' && <p>구매와 결제는 유사나 사이트에서 진행됩니다.</p>}
    {error ? <p role="alert">콘텐츠를 불러오지 못했습니다.</p> : !data?.length && <p>아직 공개된 콘텐츠가 없습니다.</p>}
    {data?.map(({ id, title, body, checkout_url }) => {
      const link = section === 'store' ? usanaLink(checkout_url) : null;
      return <article key={id} className="lab-panel"><h2>{title}</h2><p className="lab-copy">{body}</p>
        {link && <a className="lab-button" href={link} rel="noopener noreferrer">유사나 사이트에서 구매 ↗</a>}
      </article>;
    })}
  </section>;
}
