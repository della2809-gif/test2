import { labPublicClient, sections } from '../../lib/lab';
import { headers } from 'next/headers';
import { labHomeHref } from '../../lib/lab-host.mjs';
import './lab.css';
import '../../public/routines.css';

export const metadata = { title: '28데이즈랩', description: '28데이즈랩 아티클, 챌린지, 스토어, 마이노트' };
export const dynamic = 'force-dynamic';

export default async function LabLayout({ children }) {
  const db = labPublicClient();
  const [{ data }, requestHeaders] = await Promise.all([
    db ? db.from('lab_menu').select('id,label,section').eq('visible', true).order('position').order('id') : {},
    headers(),
  ]);
  const menu = data ?? Array.from(sections, ([section, label]) => ({ id: section, section, label }));
  const home = labHomeHref(requestHeaders.get('host'));
  return <div className="lab">
    <header><a className="lab-logo" href={home}>28DAYS<span>LAB</span></a>
      <nav aria-label="28데이즈랩 메뉴">{menu.map(({ id, section, label }) => <a key={id} href={`/lab/${section}`}>{label}</a>)}</nav>
    </header>
    {children}
    <footer className="lab-footer">
      <div className="lab-footer-brand"><a href={home}>28DAYSLAB</a><small>© {new Date().getFullYear()} 28DAYSLAB</small></div>
      <nav aria-label="하단 메뉴"><a href={home === '/' ? '/index.html' : '/'}>지구랩 홈</a><a href="/lab/admin">관리자</a></nav>
    </footer>
  </div>;
}
