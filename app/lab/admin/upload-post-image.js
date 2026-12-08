import { createClient } from '@supabase/supabase-js';
import { preparePostImage } from '../actions';
import { postImageBucket, postImageFiles, postImageMaxBytes } from '../../../lib/lab-post-images';

export async function uploadPostImage(file) {
  if (!postImageFiles.has(file.type) || file.size < 1 || file.size > postImageMaxBytes) {
    return { error: 'JPG, PNG, WebP 파일을 최대 4MB까지 선택해 주세요.' };
  }
  try {
    const target = await preparePostImage(file.type, file.size);
    if (target.error) return target;
    const client = createClient(target.url, target.key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { error } = await client.storage.from(postImageBucket)
      .uploadToSignedUrl(target.path, target.token, file, { contentType: file.type });
    return error ? { error: '업로드하지 못했습니다. 파일을 다시 선택해 주세요.' } : { path: target.path };
  } catch {
    return { error: '이미지를 올리지 못했습니다. 다시 시도해 주세요.' };
  }
}
