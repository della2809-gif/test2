import { notFound, redirect } from 'next/navigation';
import { labAdmin, labPublicClient, labSession, sectionMedia, sections } from '../../../lib/lab';
import SectionShell from '../section-shell';
import ArticleCards from '../article-cards';
import RoutineCatalog from '../routine-catalog';
import { previewArticles } from '../../../lib/lab-articles';
import { deleteNote, labSignOut, saveNote } from '../actions';
import { labBreadcrumbs, labMetadata, labWebPage, privateLabRobots, publicLabSections } from '../../../lib/lab-seo';
import StructuredData from '../structured-data';
import { routineImages } from '../../../lib/lab-routine-images';

export async function generateMetadata({ params }) {
  const { section } = await params;
  if (!sections.has(section)) notFound();
  if (section === 'notes') return { title: '마이노트 | 28데이즈랩', robots: privateLabRobots };
  return labMetadata({ ...publicLabSections[section], path: `/lab/${section}` });
}

const introductions = {
  articles: '일상을 바꾸는 새로운 관점을 읽어 보세요.',
  challenges: '오늘 시작할 수 있는 작은 실천을 찾아보세요.',
};

async function Notes({ result, cover }) {
  const session = await labSession();
  if (!session) redirect('/lab/login');
  const [{ data, error }, role] = await Promise.all([
    session.supabase.from('lab_notes').select('id,body,created_at').eq('user_id', session.user.id).order('created_at', { ascending: false }),
    labAdmin(session),
  ]);
  return <SectionShell title="마이노트" description="나만 볼 수 있는 기록을 남겨 보세요." cover={cover}>
    {role === 'admin' && <p><a href="/lab/admin">관리자 열기</a></p>}
    {result && <p role="status">{result === 'saved' ? '노트를 저장했습니다.' : result === 'deleted' ? '노트를 삭제했습니다.' : '요청을 완료하지 못했습니다.'}</p>}
    {error ? <p role="alert">노트를 불러오지 못했습니다.</p> : <>
      <form className="lab-panel" action={saveNote}>
        <label>새 노트<textarea name="body" rows={4} maxLength={4000} required /></label><button className="earth-cta">노트 저장</button>
      </form>
      {data.map(({ id, body }) => <article key={id} className="lab-panel">
        <form action={saveNote}><input type="hidden" name="id" value={id} />
          <label>기록<textarea name="body" defaultValue={body} rows={4} maxLength={4000} required /></label><button className="earth-cta">수정 저장</button>
        </form>
        <details><summary>삭제하기</summary><form action={deleteNote}><input type="hidden" name="id" value={id} /><button className="lab-secondary">노트 삭제 확인</button></form></details>
      </article>)}
    </>}
    <form action={labSignOut}><button className="lab-secondary">로그아웃</button></form>
  </SectionShell>;
}

export default async function Section({ params, searchParams }) {
  const { section } = await params;
  if (!sections.has(section)) notFound();
  const db = labPublicClient();
  if (section === 'notes') return <Notes result={(await searchParams).result} cover={await sectionMedia(db, section)} />;
  const path = `/lab/${section}`;
  const seo = publicLabSections[section];
  const trail = [[seo.name, path]];
  const graph = <StructuredData nodes={[
    labWebPage({ ...seo, path, trail, type: 'CollectionPage' }), labBreadcrumbs(path, trail),
  ]} />;
  if (section === 'store') {
    const [cover, images] = await Promise.all([sectionMedia(db, section), routineImages(db)]);
    return <RoutineCatalog cover={cover} images={images}>{graph}</RoutineCatalog>;
  }
  const [{ data, error }, cover] = await Promise.all([
    db ? db.from('lab_posts').select('id,title,body,created_at,image_path,image_alt,youtube_id')
      .eq('section', section).eq('published', true).order('created_at', { ascending: false }).order('id') : {},
    sectionMedia(db, section),
  ]);
  return <SectionShell title={sections.get(section)} description={introductions[section]} cover={cover}>
    {graph}
    {error ? <p role="alert" className="lab-panel">콘텐츠를 불러오지 못했습니다.</p> : <ArticleCards articles={data?.length ? data : previewArticles(section)} cover={cover} section={section} label={sections.get(section)} />}
  </SectionShell>;
}
