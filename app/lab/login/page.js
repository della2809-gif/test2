import { redirect } from 'next/navigation';
import { labAdmin, labOrigin, labPublicClient, labSession } from '../../../lib/lab';
import { startAdminLogin, startLabLogin } from '../actions';
import SectionShell from '../section-shell';

export default async function Login({ searchParams }) {
  const { target, result } = await searchParams;
  const admin = target === 'admin';
  const session = await labSession();
  if (admin && session && await labAdmin(session) === 'admin') redirect('/lab/admin');
  if (!admin && session) redirect('/lab/notes');
  const ready = Boolean(labOrigin() && labPublicClient());
  const form = <section className="lab-panel">
    {admin ? <h1>관리자 로그인</h1> : <h2>카카오로 로그인</h2>}
    <p>{admin ? '등록된 관리자 이메일과 비밀번호를 입력하세요.' : '카카오 계정으로 28데이즈랩에 로그인하세요.'}</p>
    {result === 'failed' && <p role="alert">{admin ? '관리자로 로그인하지 못했습니다. 이메일과 비밀번호를 확인해 주세요.' : '로그인이 완료되지 않았습니다. 다시 시도해 주세요.'}</p>}
    {admin ? <form action={startAdminLogin}>
      <label>이메일<input name="email" type="email" autoComplete="username" maxLength={254} required disabled={!ready} /></label>
      <label>비밀번호<input name="password" type="password" autoComplete="current-password" maxLength={1024} required disabled={!ready} /></label>
      <button disabled={!ready}>관리자 로그인</button>
      {!ready && <p>관리자 로그인 연결을 준비 중입니다.</p>}
    </form> : ready
      ? <form action={startLabLogin}><button className="lab-kakao">카카오로 시작하기</button></form>
      : <p>카카오 로그인 연결을 준비 중입니다.</p>}
  </section>;
  return admin ? form : <SectionShell title="마이노트" description="로그인하면 내 기록을 확인하고 이어서 작성할 수 있어요.">{form}</SectionShell>;
}
