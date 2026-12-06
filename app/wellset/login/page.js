import { redirect } from 'next/navigation';
import { authConfigured, currentMember } from '../../../lib/supabase';
import { startKakao } from '../actions';

export default async function Login({ searchParams }) {
  const { error } = await searchParams;
  if (await currentMember()) redirect('/wellset/account');
  return <><a className="brand" href="/wellset">WELLSET</a><h1>웰셋 시작하기</h1>
    <p>카카오 계정 하나로 가입하고 로그인할 수 있어요.</p>
    {error && error !== 'setup' && <p role="alert">카카오 로그인이 완료되지 않았어요. 다시 시도해 주세요.</p>}
    {authConfigured() ? <form action={startKakao}><button className="kakao">카카오로 시작하기</button></form>
      : <p>카카오 로그인 연결을 준비 중이에요.</p>}
    <a href="/">지구랩 홈으로</a></>;
}
