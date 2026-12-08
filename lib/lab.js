import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { cache } from 'react';
import { authClient } from './supabase';

export const sections = new Map([
  ['articles', '아티클'], ['challenges', '챌린지'], ['store', '스토어'], ['notes', '마이노트'],
]);

export const mediaBucket = 'lab-section-media';
export const mediaExtensions = new Map([
  ['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp'],
  ['video/mp4', 'mp4'], ['video/webm', 'webm'],
]);

export async function sectionMedia(db, section) {
  if (!db) return null;
  const { data } = await db.from('lab_section_media').select('object_path,alt_text').eq('section', section).maybeSingle();
  if (!data) return null;
  return { ...data, url: db.storage.from(mediaBucket).getPublicUrl(data.object_path).data.publicUrl };
}

export function labOrigin() {
  try {
    const url = new URL(process.env.LAB_SITE_URL);
    return url.protocol === 'https:' || (url.protocol === 'http:' && ['127.0.0.1','localhost'].includes(url.hostname)) ? url.origin : null;
  } catch { return null; }
}

export function labPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

export const labVisibleMenu = cache(async () => {
  const db = labPublicClient();
  const { data } = db ? await db.from('lab_menu').select('id,label,section').eq('visible', true).order('position').order('id')
    .abortSignal(AbortSignal.timeout(5000)) : {};
  return data ?? null;
});

export async function labSession(writable = false) {
  if (!labOrigin() || !labPublicClient()) return null;
  const supabase = await authClient({ writable });
  const { data } = await supabase.auth.getUser();
  return data.user && !data.user.is_anonymous ? { supabase, user: data.user } : null;
}

export async function labAdmin(session) {
  const { data, error } = await session.supabase.from('lab_admins')
    .select('user_id').eq('user_id', session.user.id).maybeSingle();
  return error ? 'unavailable' : data ? 'admin' : 'member';
}

export function usanaLink(value) {
  if (!value || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !/^(?:[a-z0-9-]+\.)*usana\.com$/.test(url.hostname)) return null;
    return url.href.length <= 2048 ? url.href : null;
  } catch { return null; }
}
