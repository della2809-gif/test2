import { labPublicClient, sections } from '../../lib/lab';
import { labHomePath } from '../../lib/lab-host.mjs';
import './lab.css';
import '../../public/routines.css';

export const metadata = { title: '28데이즈랩', description: '28데이즈랩 아티클, 챌린지, 스토어, 마이노트' };
export const dynamic = 'force-dynamic';

export default async function LabLayout({ children }) {
  const db = labPublicClient();
  const { data } = db ? await db.from('lab_menu').select('id,label,section').eq('visible', true).order('position').order('id') : {};
  const menu = data ?? Array.from(sections, ([section, label]) => ({ id: section, section, label }));
  return <div className="lab">
    <header><a className="lab-logo" href={labHomePath}>28DAYS<span>LAB</span></a>
      <nav aria-label="28데이즈랩 메뉴">{menu.map(({ id, section, label }) => <a key={id} href={`/lab/${section}`}>{label}</a>)}</nav>
    </header>
    {children}
    <footer className="lab-footer">
      <div className="lab-footer-brand"><a href={labHomePath}>28DAYSLAB</a><small>© {new Date().getFullYear()} 28DAYSLAB</small></div>
      <nav aria-label="하단 메뉴"><a href="/lab/admin">관리자</a></nav>
    </footer>
  </div>;
}
