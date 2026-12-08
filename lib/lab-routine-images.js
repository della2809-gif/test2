import 'server-only';
import { postImage } from './lab-post-images';
import { youtubeVideo } from './lab-youtube.mjs';

function routineImage(post) {
  const video = youtubeVideo(post.youtube_id);
  return video ? { src: video.thumbnail, alt: '', isVideo: true } : postImage(post);
}

export async function routineImages(db) {
  if (!db) return new Map();
  const { data } = await db.from('lab_posts').select('routine_slug,image_path,image_alt,youtube_id')
    .eq('section', 'store').eq('published', true).not('routine_slug', 'is', null);
  return new Map((data ?? []).map((post) => [post.routine_slug, routineImage(post)]).filter(([, image]) => image));
}
