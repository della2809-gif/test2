'use server';

import { redirect } from 'next/navigation';
import { authClient } from '../../lib/supabase';
import { labAdmin, labOrigin, labPublicClient, labSession, sections, usanaLink } from '../../lib/lab';

const field = (form, key) => String(form.get(key) ?? '').trim();
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const done = (path, result) => redirect(`${path}?result=${result}`);

export async function startLabLogin() {
  const origin = labOrigin();
  if (!origin || !labPublicClient()) done('/lab/login', 'setup');
  const supabase = await authClient({ writable: true });
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'kakao', options: { redirectTo: new URL('/lab/auth/callback', origin).href, skipBrowserRedirect: true },
  });
  if (error || !data.url) done('/lab/login', 'failed');
  redirect(data.url);
}

export async function startAdminLogin(form) {
  const fail = () => redirect('/lab/login?target=admin&result=failed');
  const email = field(form, 'email');
  const password = form.get('password');
  if (!labOrigin() || !labPublicClient() || !email || email.length > 254 ||
      typeof password !== 'string' || !password || password.length > 1024) fail();
  const supabase = await authClient({ writable: true });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) fail();
  if (await labAdmin({ supabase, user: data.user }) !== 'admin') {
    await supabase.auth.signOut({ scope: 'local' });
    fail();
  }
  redirect('/lab/admin');
}

export async function labSignOut() {
  const session = await labSession(true);
  if (session) {
    const { error } = await session.supabase.auth.signOut({ scope: 'local' });
    if (error) done('/lab/notes', 'failed');
  }
  redirect('/lab/login');
}

async function requireAdmin() {
  const session = await labSession();
  if (!session) redirect('/lab/login?target=admin');
  if (await labAdmin(session) !== 'admin') redirect('/lab/login?target=admin');
  return session.supabase;
}

async function saveRow(db, table, id, row, path) {
  const query = id ? db.from(table).update(row).eq('id', id) : db.from(table).insert(row);
  const { data, error } = await query.select('id').maybeSingle();
  done(path, error || !data ? 'failed' : 'saved');
}

export async function saveMenu(form) {
  const db = await requireAdmin();
  const id = field(form, 'id');
  const label = field(form, 'label');
  const section = field(form, 'section');
  const sort = field(form, 'position');
  if ((id && !uuid.test(id)) || !label || label.length > 60 || !sections.has(section) || !/^\d{1,3}$/.test(sort)) done('/lab/admin', 'invalid');
  await saveRow(db, 'lab_menu', id, { label, section, position: Number(sort), visible: form.get('visible') === 'on' }, '/lab/admin');
}

export async function savePost(form) {
  const db = await requireAdmin();
  const id = field(form, 'id');
  const section = field(form, 'section');
  const title = field(form, 'title');
  const body = field(form, 'body');
  const checkout_url = section === 'store' ? usanaLink(field(form, 'checkout_url')) : null;
  if ((id && !uuid.test(id)) || section === 'notes' || !sections.has(section) ||
      !title || title.length > 120 || !body || body.length > 24000) done('/lab/admin', 'invalid');
  if (section === 'store' && !checkout_url) done('/lab/admin', 'link');
  await saveRow(db, 'lab_posts', id, { section, title, body, checkout_url, published: form.get('published') === 'on' }, '/lab/admin');
}

export async function saveNote(form) {
  const session = await labSession();
  if (!session) redirect('/lab/login');
  const body = field(form, 'body');
  const id = field(form, 'id');
  if (!body || body.length > 4000 || (id && !uuid.test(id))) done('/lab/notes', 'invalid');
  await saveRow(session.supabase, 'lab_notes', id, { body }, '/lab/notes');
}

export async function deleteNote(form) {
  const session = await labSession();
  if (!session) redirect('/lab/login');
  const id = field(form, 'id');
  if (!uuid.test(id)) done('/lab/notes', 'invalid');
  const { data, error } = await session.supabase.from('lab_notes').delete().eq('id', id).select('id').maybeSingle();
  done('/lab/notes', error || !data ? 'failed' : 'deleted');
}
