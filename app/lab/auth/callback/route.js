import { NextResponse } from 'next/server';
import { authClient } from '../../../../lib/supabase';
import { labOrigin, labPublicClient } from '../../../../lib/lab';

export async function GET(request) {
  const origin = labOrigin();
  const code = request.nextUrl.searchParams.get('code');
  let path = '/lab/login?result=failed';
  if (code && origin && labPublicClient() && !request.nextUrl.searchParams.has('error')) {
    const supabase = await authClient({ writable: true });
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) path = '/lab/notes';
  }
  const response = NextResponse.redirect(origin ? new URL(path, origin) : new URL(path, request.url));
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
