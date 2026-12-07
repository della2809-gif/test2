import { labPublicClient, sections } from '../../lib/lab';
import './lab.css';

export const metadata = { title: '28데이즈랩', description: '28데이즈랩 아티클, 챌린지, 스토어, 마이노트' };
export const dynamic = 'force-dynamic';

export default async function LabLayout({ children }) {
  const db = labPublicClient();
  const { data } = db ? await db.from('lab_menu').select('id,label,section').eq('visible', true).order('position').order('id') : {};
  const menu = data ?? Array.from(sections, ([section, label]) => ({ id: section, section, label }));
  return <div className="lab">
    <header><a className="lab-logo" href="/lab">28DAYS<span>LAB</span></a>
      <nav aria-label="28데이즈랩 메뉴">{menu.map(({ id, section, label }) => <a key={id} href={`/lab/${section}`}>{label}</a>)}</nav>
    </header>
    {children}
    <footer><a href="/">지구랩 홈</a><a href="/lab/admin">관리자</a></footer>
  </div>;
}
