'use server';

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { authClient } from '../../lib/supabase';
import { routines } from '../../lib/routines';
import { isPostImageName, postImageBucket, postImageFiles, postImageMaxBytes } from '../../lib/lab-post-images';
import { inlineImages, maxInlineImages, maxPostBody } from '../../lib/lab-inline-images.mjs';
import { youtubeIdFromUrl } from '../../lib/lab-youtube.mjs';
import { labAdmin, labOrigin, labPublicClient, labSession, mediaBucket, mediaExtensions, sections, usanaLink } from '../../lib/lab';
import { bookmarkArticlePath, bookmarkReturnCookie } from '../../lib/lab-bookmark-return';

const field = (form, key) => String(form.get(key) ?? '').trim();
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const done = (path, result) => redirect(`${path}${path.includes('?') ? '&' : '?'}result=${result}`);

export async function startLabLogin(form) {
  const origin = labOrigin();
  if (!origin || !labPublicClient()) done('/lab/login', 'setup');
  const article = field(form, 'article');
  const jar = await cookies();
  if (bookmarkArticlePath(article)) {
    jar.set(bookmarkReturnCookie, article, { httpOnly: true, sameSite: 'lax', secure: origin.startsWith('https:'), path: '/lab', maxAge: 600 });
  } else {
    jar.set(bookmarkReturnCookie, '', { path: '/lab', maxAge: 0 });
  }
  const supabase = await authClient({ writable: true });
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'kakao',
    options: {
      redirectTo: new URL('/lab/auth/callback', origin).href,
      skipBrowserRedirect: true,
      // `scopes` adds to Supabase's defaults; the OAuth `scope` parameter replaces them.
      // With no Kakao profile consent items enabled, login uses only the account ID.
      queryParams: { scope: '' },
    },
  });
  if (error || !data.url) done('/lab/login', 'failed');
  redirect(data.url);
}

export async function setArticleBookmark(_state, form) {
  const id = field(form, 'post_id').toLowerCase();
  const path = bookmarkArticlePath(id);
  const intent = field(form, 'intent');
  if (!path || !['save', 'remove'].includes(intent)) return { message: '저장할 아티클을 확인해 주세요.' };
  const session = await labSession(true);
  if (!session) redirect(`/lab/login?article=${id}`);

  const table = session.supabase.from('lab_article_bookmarks');
  const saved = intent === 'save';
  const { error } = saved ? await table.upsert({ user_id: session.user.id, post_id: id },
    { onConflict: 'user_id,post_id', ignoreDuplicates: true })
    : await table.delete().eq('user_id', session.user.id).eq('post_id', id);
  if (error) return { message: '즐겨찾기를 변경하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  revalidatePath('/lab/notes');
  revalidatePath(path);
  return { saved, message: saved ? '마이노트에 저장했어요.' : '즐겨찾기에서 뺐어요.' };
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

export async function preparePostImage(type, size) {
  const db = await requireAdmin();
  const extension = postImageFiles.get(type);
  if (!extension || !Number.isSafeInteger(size) || size < 1 || size > postImageMaxBytes) {
    return { error: 'JPG, PNG, WebP 파일을 최대 4MB까지 올릴 수 있습니다.' };
  }
  const path = crypto.randomUUID() + '.' + extension;
  const { data, error } = await db.storage.from(postImageBucket).createSignedUploadUrl(path);
  if (error || !data?.token) return { error: '이미지 업로드를 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.' };
  return { path, token: data.token, url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY };
}

export async function prepareSectionUpload(section, type, size) {
  const db = await requireAdmin();
  const extension = mediaExtensions.get(type);
  if (!sections.has(section) || !extension || !Number.isSafeInteger(size) || size < 1 || size > 20 * 1024 * 1024) {
    return { error: '지원하는 파일 형식과 20MB 제한을 확인해 주세요.' };
  }
  const path = `${crypto.randomUUID()}.${extension}`;
  const { data, error } = await db.storage.from(mediaBucket).createSignedUploadUrl(path);
  if (error || !data) return { error: '업로드를 시작하지 못했습니다. 저장소 설정을 확인해 주세요.' };
  return { path, token: data.token, url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY };
}

export async function saveSectionMedia(section, path, altText) {
  const db = await requireAdmin();
  if (!sections.has(section) || typeof path !== 'string' || !/^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$/.test(path) ||
      typeof altText !== 'string' || altText.length > 160) return { error: '첨부 파일 정보를 확인해 주세요.' };
  const publicUrl = db.storage.from(mediaBucket).getPublicUrl(path).data.publicUrl;
  const uploaded = await fetch(publicUrl, { method: 'HEAD', cache: 'no-store' }).catch(() => null);
  if (!uploaded?.ok) return { error: '업로드한 파일을 찾을 수 없습니다.' };
  const { error } = await db.from('lab_section_media').upsert({ section, object_path: path, alt_text: altText.trim() });
  return error ? { error: '메뉴에 파일을 연결하지 못했습니다.' } : {};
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
  const path = '/lab/admin?view=menu';
  if ((id && !uuid.test(id)) || !label || label.length > 60 || !sections.has(section) || !/^\d{1,3}$/.test(sort)) done(path, 'invalid');
  await saveRow(db, 'lab_menu', id, { label, section, position: Number(sort), visible: form.get('visible') === 'on' }, path);
}

export async function savePost(_previousState, form) {
  const db = await requireAdmin();
  const id = field(form, 'id');
  const section = field(form, 'section');
  const path = ['articles', 'challenges', 'store'].includes(section) ? `/lab/admin?view=${section}` : '/lab/admin';
  const title = field(form, 'title');
  const body = field(form, 'body').replaceAll('\r\n', '\n').replaceAll('\r', '\n');
  const intent = field(form, 'intent');
  const routineSlug = field(form, 'routine_slug');
  const checkout_url = section === 'store' ? usanaLink(field(form, 'checkout_url')) : null;
  if ((id && !uuid.test(id)) || !['articles', 'challenges', 'store'].includes(section) ||
      !['draft', 'publish'].includes(intent) || !title || title.length > 120 || !body || body.length > maxPostBody) {
    return { error: '제목과 본문을 입력하고 글자 수를 확인해 주세요.' };
  }
  if (intent === 'publish' && /\[작성할 내용\]/.test(body)) {
    return { error: '본문의 [작성할 내용]을 모두 채운 뒤 게시해 주세요.' };
  }
  if (section === 'store' && !checkout_url) return { error: 'https://로 시작하는 유사나 공식 구매 링크를 입력해 주세요.' };
  if (routineSlug && (section !== 'store' || !routines.some(({ slug }) => slug === routineSlug))) {
    return { error: '연결할 루틴프로그램을 다시 선택해 주세요.' };
  }

  const published = intent === 'publish';
  const imagePath = field(form, 'image_path');
  const imageAlt = field(form, 'image_alt');
  const videoUrl = field(form, 'youtube_url');
  const youtubeId = youtubeIdFromUrl(videoUrl);
  if (videoUrl && !youtubeId) return { error: '유튜브 동영상의 공유 링크를 입력해 주세요.' };
  if ((imagePath && !isPostImageName(imagePath)) || imageAlt.length > 160) {
    return { error: '대표 이미지 또는 이미지 설명을 확인해 주세요.' };
  }
  const inline = inlineImages(body);
  if (inline.length > maxInlineImages) return { error: '본문 사진은 글당 최대 10장까지 넣을 수 있습니다.' };
  const paths = [...new Set([imagePath, ...inline.map((image) => image.path)].filter(Boolean))];
  const images = await Promise.all(paths.map((path) => db.storage.from(postImageBucket).info(path)));
  if (images.some(({ data, error }) => error || !data)) {
    return { error: '업로드한 이미지를 확인하지 못했습니다. 해당 사진을 다시 올려 주세요.' };
  }
  const row = { title, body, checkout_url, published, ...(section === 'store' ? { routine_slug: routineSlug || null } : {}) };
  if (form.has('image_path')) Object.assign(row, { image_path: imagePath || null, image_alt: imagePath ? imageAlt : '' });
  if (form.has('youtube_url')) row.youtube_id = youtubeId;
  const query = id ? db.from('lab_posts').update(row).eq('id', id).eq('section', section)
    : db.from('lab_posts').insert({ ...row, section });
  const { data, error } = await query.select('id').maybeSingle();
  if (error?.code === '23505' && routineSlug) {
    return { error: '이 루틴에 이미 공개 글이 있습니다. 기존 연결을 해제하거나 공개를 내린 뒤 다시 게시해 주세요.' };
  }
  if (error || !data) return { error: '저장하지 못했습니다. 작성 내용은 그대로 있으니 잠시 후 다시 시도해 주세요.' };
  revalidatePath('/lab');
  revalidatePath('/');
  revalidatePath(`/lab/${section}`);
  revalidatePath('/sitemap.xml');
  if (section === 'store') revalidatePath('/lab/store/[slug]', 'page');
  else revalidatePath(`/lab/${section}/${data.id}`);
  done(`${path}&edit=${data.id}`, published ? 'published' : 'draft');
}

export async function saveRoutineCheckout(form) {
  const db = await requireAdmin();
  const path = '/lab/admin?view=store';
  const slug = field(form, 'slug');
  if (!routines.some((routine) => routine.slug === slug)) done(path, 'invalid');
  const input = field(form, 'checkout_url');
  const checkout_url = usanaLink(input);
  if (input && !checkout_url) done(path, 'link');
  const { error } = await db.from('lab_routine_checkout').upsert({ slug, checkout_url });
  if (error) done(path, 'failed');
  revalidatePath(`/lab/store/${slug}`);
  done(path, 'saved');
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
