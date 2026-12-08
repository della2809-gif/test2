import { labPublicClient } from '../lib/lab';
import { labPostId, labPreviewId, labUrl, publicLabSections } from '../lib/lab-seo';
import { routines } from '../lib/routines';
import { labHomePath } from '../lib/lab-host.mjs';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const paths = [labHomePath, ...Object.keys(publicLabSections).map((key) => `/lab/${key}`),
    ...routines.map(({ slug }) => `/lab/store/${slug}`)];
  const db = labPublicClient();
  if (db) {
    // Only real, published pages with their own detail route are submitted.
    const pageSize = 500;
    let cursor;
    while (paths.length < 50000) {
      let page = db.from('lab_posts').select('id,section')
        .eq('published', true).in('section', ['articles', 'challenges']).order('id').limit(pageSize);
      if (cursor) page = page.gt('id', cursor);
      const { data, error } = await page;
      if (error) throw new Error('Published 28DaysLab sitemap entries could not be loaded.');
      for (const { id, section } of data) {
        if (labPostId.test(id) && !labPreviewId.test(id)) paths.push(`/lab/${section}/${id}`);
      }
      if (data.length < pageSize) break;
      cursor = data.at(-1).id;
    }
  }
  return paths.slice(0, 50000).map((path) => ({ url: labUrl(path) }));
}
