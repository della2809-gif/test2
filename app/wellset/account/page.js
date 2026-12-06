import { redirect } from 'next/navigation';
import { currentMember } from '../../../lib/supabase';
import { signOut } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Account({ searchParams }) {
  const member = await currentMember();
  if (!member) redirect('/wellset/login');
  const { error: pageError } = await searchParams;
  const { data, error } = await member.supabase.from('wellset_profiles').select('name').eq('user_id', member.user.id).maybeSingle();
  if (!error && !data) redirect('/wellset/onboarding');
  return <><a className="brand" href="/wellset">WELLSET</a><h1>{data ? `${data.name}님, 반가워요` : '내 웰셋 계정'}</h1>
    {error && <p role="alert">프로필을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>}
    {pageError === 'logout' && <p role="alert">로그아웃하지 못했어요. 다시 시도해 주세요.</p>}
    <form action={signOut}><button>로그아웃</button></form></>;
}
