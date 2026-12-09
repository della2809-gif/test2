import { NextResponse } from 'next/server';
import { authClient } from '../../../../lib/supabase';
import { labOrigin, labPublicClient } from '../../../../lib/lab';
import { bookmarkArticlePath, bookmarkReturnCookie } from '../../../../lib/lab-bookmark-return';

export async function GET(request) {
  const origin = labOrigin();
  const code = request.nextUrl.searchParams.get('code');
  const article = request.cookies.get(bookmarkReturnCookie)?.value;
  const returnPath = bookmarkArticlePath(article);
  let path = '/lab/login?result=failed' + (returnPath ? `&article=${article}` : '');
  if (code && origin && labPublicClient() && !request.nextUrl.searchParams.has('error')) {
    const supabase = await authClient({ writable: true });
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) path = returnPath ?? '/lab/notes';
  }
  const response = NextResponse.redirect(origin ? new URL(path, origin) : new URL(path, request.url));
  if (article) response.cookies.set(bookmarkReturnCookie, '', { path: '/lab', maxAge: 0 });
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
