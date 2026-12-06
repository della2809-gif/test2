'use server';

import { redirect } from 'next/navigation';
import { authClient, authConfigured } from '../../lib/supabase';

export async function startKakao() {
  if (!authConfigured()) redirect('/wellset/login?error=setup');
  const supabase = await authClient({ writable: true });
  const redirectTo = new URL('/wellset/auth/callback', process.env.WELLSET_SITE_URL).href;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'kakao', options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error || !data.url) redirect('/wellset/login?error=oauth');
  redirect(data.url);
}

export async function saveProfile(formData) {
  if (!authConfigured()) redirect('/wellset/login?error=setup');
  const supabase = await authClient({ writable: true });
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/wellset/login');

  const name = String(formData.get('name') ?? '').trim();
  const birthDate = String(formData.get('birthDate') ?? '');
  const date = new Date(`${birthDate}T00:00:00.000Z`);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) && birthDate >= '1900-01-01' && birthDate <= today &&
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === birthDate;
  if (!name || name.length > 80 || !validDate) redirect('/wellset/onboarding?error=invalid');

  const { error } = await supabase.from('wellset_profiles').upsert({
    user_id: data.user.id, name, birth_date: birthDate,
  }, { onConflict: 'user_id', ignoreDuplicates: true });
  if (error) redirect('/wellset/onboarding?error=save');
  redirect('/wellset/account');
}

export async function signOut() {
  if (authConfigured()) {
    const supabase = await authClient({ writable: true });
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) redirect('/wellset/account?error=logout');
  }
  redirect('/wellset/login');
}
