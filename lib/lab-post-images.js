export const postImageBucket = 'lab-post-images';
export const postImageMaxBytes = 4 * 1024 * 1024;
export const postImageFiles = new Map([
  ['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp'],
]);
const imageName = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

export function isPostImageName(name) {
  return typeof name === 'string' && imageName.test(name);
}

export function postImage(post, preview = false) {
  if (!isPostImageName(post?.image_path)) return null;
  return { src: '/lab/post-images/' + post.image_path + (preview ? '?preview=1' : ''), alt: post.image_alt || '' };
}
