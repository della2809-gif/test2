import { labPostId, labPreviewId } from './lab-seo';

export const bookmarkReturnCookie = 'lab-bookmark-return';

export function bookmarkArticlePath(id) {
  return typeof id === 'string' && labPostId.test(id) && !labPreviewId.test(id)
    ? `/lab/articles/${id.toLowerCase()}` : null;
}
