import 'server-only';
import { postImage } from './lab-post-images';

export async function routineImages(db) {
  if (!db) return new Map();
  const { data } = await db.from('lab_posts').select('routine_slug,image_path,image_alt')
    .eq('section', 'store').eq('published', true).not('routine_slug', 'is', null);
  return new Map((data ?? []).map((post) => [post.routine_slug, postImage(post)]).filter(([, image]) => image));
}
