import { NextResponse } from 'next/server';
import { authClient, authConfigured } from '../../../../lib/supabase';

export async function GET(request) {
  const url = new URL(request.url);
  const site = process.env.WELLSET_SITE_URL || url.origin;
  const code = url.searchParams.get('code');
  if (authConfigured() && code && !url.searchParams.has('error')) {
    const supabase = await authClient({ writable: true });
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL('/wellset/account', site));
  }
  return NextResponse.redirect(new URL('/wellset/login?error=oauth', site));
}
