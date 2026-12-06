import { redirect } from 'next/navigation';
import { currentMember } from '../../../lib/supabase';
import { saveProfile } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Onboarding({ searchParams }) {
  const member = await currentMember();
  if (!member) redirect('/wellset/login');
  const { data } = await member.supabase.from('wellset_profiles').select('user_id').eq('user_id', member.user.id).maybeSingle();
  if (data) redirect('/wellset/account');
  const { error } = await searchParams;
  return <><p className="brand">WELLSET</p><h1>가입 마무리</h1><p>처음 한 번, 이름과 생년월일을 입력해 주세요.</p>
    {error && <p role="alert">{error === 'invalid' ? '이름과 생년월일을 확인해 주세요.' : '저장하지 못했어요. 다시 시도해 주세요.'}</p>}
    <form action={saveProfile}>
      <label>이름<input name="name" autoComplete="name" maxLength={80} required /></label>
      <label>생년월일<input name="birthDate" type="date" autoComplete="bday" min="1900-01-01" required /></label>
      <button>가입 완료</button>
    </form></>;
}
