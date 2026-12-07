import { redirect } from 'next/navigation';
import { labAdmin, labSession, sections } from '../../../lib/lab';
import { labSignOut, saveMenu, savePost } from '../actions';

const messages = new Map([
  ['saved','저장했습니다.'], ['invalid','입력값을 확인해 주세요.'],
  ['link','https://로 시작하는 유사나 공식 사이트 주소(usana.com 또는 하위 도메인)를 입력해 주세요.'],
  ['failed','저장하지 못했습니다. 새로고침한 뒤 다시 시도해 주세요.'], ['denied','관리자 권한이 필요합니다.'],
]);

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

function PostForm({ post }) {
  return <form action={savePost}>
    {post && <input type="hidden" name="id" value={post.id} />}
    <SectionField value={post?.section} />
    <label>제목<input name="title" defaultValue={post?.title} maxLength={120} required /></label>
    <label>본문<textarea name="body" defaultValue={post?.body} rows={6} maxLength={24000} required /></label>
    <label>유사나 구매 링크<input name="checkout_url" type="url" defaultValue={post?.checkout_url ?? ''} maxLength={2048} /></label>
    <p>스토어 상품에만 사용합니다. 구매 링크는 유사나 공식 웹 주소를 입력하세요.</p>
    <label className="lab-check"><input name="published" type="checkbox" defaultChecked={post?.published} /> 사이트에 공개</label>
    <button>{post ? '글 수정 저장' : '새 글 저장'}</button>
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
  const [{ data: menu, error: menuError }, { data: posts, error: postError }] = await Promise.all([
    session.supabase.from('lab_menu').select('id,label,section,position,visible').order('position').order('id'),
    session.supabase.from('lab_posts').select('id,title,section,body,checkout_url,published').order('created_at', { ascending: false }),
  ]);
  const feedback = messages.get((await searchParams).result);
  return <section><h1>28데이즈랩 관리자</h1>
    <form action={labSignOut}><button className="lab-secondary">로그아웃</button></form>
    {feedback && <p role="status">{feedback}</p>}
    <div className="lab-columns">
      <section><h2>메뉴 관리</h2>
        <details className="lab-panel"><summary>새 메뉴 추가</summary><MenuForm /></details>
        {menuError && <p role="alert">메뉴 목록을 불러오지 못했습니다.</p>}
        {menu?.map((item) => <details key={item.id} className="lab-panel">
          <summary>{item.label} · {item.visible ? '표시' : '숨김'}</summary><MenuForm item={item} />
        </details>)}
      </section>
      <section><h2>글·상품 관리</h2>
        <details className="lab-panel" open><summary>새 글 또는 상품 추가</summary><PostForm /></details>
        {postError && <p role="alert">글 목록을 불러오지 못했습니다.</p>}
        {posts?.map((post) => <details key={post.id} className="lab-panel">
          <summary>{sections.get(post.section)} · {post.title} · {post.published ? '공개' : '초안'}</summary><PostForm post={post} />
        </details>)}
      </section>
    </div>
  </section>;
}
