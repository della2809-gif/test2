import { redirect } from 'next/navigation';
import { labAdmin, labSession, sectionMedia, sections } from '../../../lib/lab';
import { routines } from '../../../lib/routines';
import MediaForm from './media-form';
import SectionCover from '../section-cover';
import { labSignOut, saveMenu, saveRoutineCheckout } from '../actions';
import { labPostId } from '../../../lib/lab-seo';
import PostEditor from './post-editor';
import MemberList from './member-list';
import './editor.css';

const messages = new Map([
  ['saved','저장했습니다.'], ['invalid','입력값을 확인해 주세요.'],
  ['link','https://로 시작하는 유사나 공식 사이트 주소(usana.com 또는 하위 도메인)를 입력해 주세요.'],
  ['failed','저장하지 못했습니다. 새로고침한 뒤 다시 시도해 주세요.'], ['denied','관리자 권한이 필요합니다.'],
  ['published','공개 사이트에 게시했습니다.'], ['draft','비공개 초안으로 저장했습니다.'],
]);

const views = new Map([
  ['overview', '대시보드'], ['menu', '메뉴 관리'], ['articles', '아티클'],
  ['challenges', '챌린지'], ['store', '스토어'], ['members', '회원 관리'], ['notes', '마이노트'],
]);

function adminHref(view) {
  return view === 'overview' ? '/lab/admin' : `/lab/admin?view=${view}`;
}

function SectionField({ value, menu = false }) {
  return <label>카테고리<select name="section" defaultValue={value ?? 'articles'}>
    {Array.from(sections).filter(([key]) => menu || key !== 'notes').map(([key, label]) => <option key={key} value={key}>{label}</option>)}
  </select></label>;
}

function MenuForm({ item }) {
  return <form action={saveMenu}>
    {item && <input type="hidden" name="id" value={item.id} />}
    <label>메뉴 이름<input name="label" defaultValue={item?.label} maxLength={60} required /></label>
    <SectionField value={item?.section} menu />
    <label>순서<input name="position" type="number" min={0} max={999} defaultValue={item?.position ?? 100} required /></label>
    <label className="lab-check"><input name="visible" type="checkbox" defaultChecked={item?.visible ?? true} /> 메뉴 표시</label>
    <button>{item ? '메뉴 수정 저장' : '메뉴 추가'}</button>
  </form>;
}

export default async function Admin({ searchParams }) {
  const session = await labSession();
  if (!session) redirect('/lab/login?target=admin');
  const role = await labAdmin(session);
  if (role === 'member') redirect('/lab/login?target=admin');
  if (role !== 'admin') return <section><h1>28데이즈랩 관리자</h1>
    <p role="alert">{role === 'unavailable' ? '관리자 설정을 확인할 수 없습니다.' : '이 계정에 관리자 권한이 없습니다.'}</p>
  </section>;
  const params = await searchParams;
  const view = views.has(params.view) ? params.view : 'overview';
  const contentViews = ['articles', 'challenges', 'store'];
  const isEditorView = contentViews.includes(view);
  const editId = isEditorView && typeof params.edit === 'string' && labPostId.test(params.edit) ? params.edit : null;
  const [{ data: menu, error: menuError }, { data: posts, error: postError }, cover, routineCheckout, editing] = await Promise.all([
    session.supabase.from('lab_menu').select('id,label,section,position,visible').order('position').order('id'),
    isEditorView || view === 'overview' ? session.supabase.from('lab_posts').select('id,title,section,published')
      .order('created_at', { ascending: false }) : {},
    sections.has(view) ? sectionMedia(session.supabase, view) : null,
    view === 'store' ? session.supabase.from('lab_routine_checkout').select('slug,checkout_url') : null,
    editId ? session.supabase.from('lab_posts').select(view === 'store'
      ? 'id,title,section,body,checkout_url,published,routine_slug,image_path,image_alt,youtube_id' : 'id,title,section,body,checkout_url,published,image_path,image_alt,youtube_id')
      .eq('id', editId).eq('section', view).maybeSingle() : null,
  ]);
  const checkoutBySlug = new Map(routineCheckout?.data?.map(({ slug, checkout_url }) => [slug, checkout_url]));
  const feedback = messages.get(params.result);
  const activePosts = posts?.filter((post) => post.section === view) ?? [];
  const filter = ['published', 'draft'].includes(params.filter) ? params.filter : 'all';
  const keyword = typeof params.q === 'string' ? params.q.trim().slice(0, 120) : '';
  const shown = activePosts.filter((post) => (filter === 'all' || post.published === (filter === 'published')) &&
    post.title.toLowerCase().includes(keyword.toLowerCase()));
  return <div className="lab-admin">
    <aside className="admin-rail">
      <a className="admin-title" href="/lab/admin">28DAYS<span>LAB</span><small>관리자</small></a>
      <nav aria-label="관리자 메뉴">
        {Array.from(views, ([key, label]) => <a key={key} href={adminHref(key)} aria-current={key === view ? 'page' : undefined}>{label}</a>)}
      </nav>
      <a className="admin-site" href="/lab">사이트 보기 ↗</a>
    </aside>
    <section className="admin-workspace">
      <div className="admin-top"><span>28데이즈랩</span><form action={labSignOut}><button className="lab-secondary">로그아웃</button></form></div>
      <h1>{views.get(view)}</h1>
      {feedback && <p className="admin-feedback" role="status">{feedback}</p>}
      {sections.has(view) && <details className="lab-panel">
        <summary>메뉴 대표 이미지·동영상</summary>
        <SectionCover media={cover} />
        <MediaForm key={view} section={view} />
      </details>}
      {view === 'overview' && <>
        <section className="lab-panel"><h2>콘텐츠 작성</h2><p>카테고리별 작성 도우미로 검색 제목과 설명, 첫 문단, 출처를 점검하고 게시할 수 있습니다.</p>
          <div className="admin-editor-links">{contentViews.map((key) =>
            <a key={key} href={`${adminHref(key)}&new=1#editor`}>{views.get(key)} 작성 ↗</a>)}</div>
        </section>
        <section className="lab-panel"><h2>회원 관리</h2><a href={adminHref('members')}>가입 회원 보기 ↗</a></section>
        {(menuError || postError) && <p role="alert">일부 운영 정보를 불러오지 못했습니다.</p>}
        <div className="admin-metrics">
          <a href={adminHref('menu')}><span>표시 중인 메뉴</span><strong>{menu?.filter((item) => item.visible).length ?? '—'}</strong></a>
          {contentViews.map((key) => <a key={key} href={adminHref(key)}><span>{views.get(key)}</span>
            <strong>{posts?.filter((post) => post.section === key && post.published).length ?? '—'}</strong><small>공개</small></a>)}
        </div>
        <section className="lab-panel"><h2>최근 콘텐츠</h2>
          {posts?.slice(0, 6).map((post) => <a className="admin-recent" key={post.id} href={`${adminHref(post.section)}&edit=${post.id}`}>
            <span>{post.title}<small>{views.get(post.section)}</small></span><span className="admin-status" data-published={post.published}>{post.published ? '공개' : '초안'}</span>
          </a>)}
          {!postError && !posts?.length && <p>아직 등록된 콘텐츠가 없습니다.</p>}
        </section>
      </>}
      {view === 'menu' && <>
        <details className="lab-panel"><summary>새 메뉴 추가</summary><MenuForm /></details>
        {menuError && <p role="alert">메뉴 목록을 불러오지 못했습니다.</p>}
        {menu?.map((item) => <details key={item.id} className="lab-panel">
          <summary>{item.label} · 순서 {item.position} · {item.visible ? '표시' : '숨김'}</summary><MenuForm item={item} />
        </details>)}
      </>}
      {view === 'store' && <section className="lab-panel">
        <h2>28일 루틴프로그램 기본 구매 링크</h2>
        <p>루틴에 연결된 공개 글이 있으면 그 글의 구매 링크가 우선합니다. 공개 글이 없을 때는 여기서 설정한 기본 링크를 사용합니다.</p>
        {routineCheckout?.error ? <p role="alert">구매 링크 설정을 불러오지 못했습니다. 28데이즈랩 DB 설정을 확인해 주세요.</p> :
          routines.map(({ slug, name }) => <details key={slug} className="lab-panel">
            <summary>{name} · {checkoutBySlug.get(slug) ? '등록됨' : '미등록'}</summary>
            <form action={saveRoutineCheckout}>
              <input type="hidden" name="slug" value={slug} />
              <label>{name} 유사나 결제 링크<input type="url" name="checkout_url" defaultValue={checkoutBySlug.get(slug) ?? ''} maxLength={2048} placeholder="https://www.usana.com/…" /></label>
              <button>구매 링크 저장</button>
            </form>
          </details>)}
      </section>}
      {isEditorView && <>
        <div className="admin-list-tools">
          <nav aria-label="게시 상태 필터">{[['all', '전체'], ['published', '공개'], ['draft', '초안']].map(([key, label]) =>
            <a key={key} aria-current={filter === key ? 'page' : undefined} href={`${adminHref(view)}&filter=${key}&q=${encodeURIComponent(keyword)}`}>{label}</a>)}</nav>
          <a className="lab-button" href={`${adminHref(view)}&new=1#editor`}>{view === 'store' ? '상품 등록' : '새 글 작성'}</a>
        </div>
        {editing?.data ? <section id="editor" className="lab-panel"><h2>내용 수정</h2>
          <PostEditor key={editing.data.id} post={editing.data} section={view} />
        </section> : editId ? <p role="alert">{editing?.error ? '글을 불러오지 못했습니다.' : '이 카테고리에서 해당 글을 찾을 수 없습니다.'}</p> :
          params.new === '1' && <section id="editor" className="lab-panel"><h2>{view === 'store' ? '새 상품' : '새 글'}</h2>
            <PostEditor key={view} section={view} />
          </section>}
        <form action="/lab/admin" method="get" className="admin-post-search">
          <input type="hidden" name="view" value={view} /><input type="hidden" name="filter" value={filter} />
          <label>제목으로 찾기<input name="q" type="search" defaultValue={keyword} maxLength={120} /></label>
          <button>검색</button>
        </form>
        {postError ? <p role="alert">콘텐츠 목록을 불러오지 못했습니다.</p> : !shown.length && <p className="lab-panel">조건에 맞는 콘텐츠가 없습니다.</p>}
        {shown.map((post) => <a key={post.id} className="admin-recent" href={`${adminHref(view)}&edit=${post.id}#editor`}>
          <span>{post.title}</span><span className="admin-status" data-published={post.published}>{post.published ? '공개' : '초안'}</span>
        </a>)}
      </>}
      {view === 'members' && <MemberList supabase={session.supabase} before={params.before} member={params.member} />}
      {view === 'notes' && <section className="lab-panel">
        <h2>회원 개인 기록</h2><p>마이노트는 작성한 회원만 볼 수 있습니다.</p>
        <div className="admin-editor-links"><a href="/lab/notes">내 마이노트 열기 ↗</a>
          <a href={adminHref('members')}>가입 회원 목록 ↗</a></div>
      </section>}
    </section>
  </div>;
}
