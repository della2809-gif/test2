import { headers } from 'next/headers';
import { labCanonicalOrigin, labUrl } from '../lib/lab-seo';

export const dynamic = 'force-dynamic';

export default async function robots() {
  const host = (await headers()).get('host')?.toLowerCase();
  if (host !== new URL(labCanonicalOrigin).hostname) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: labUrl('/sitemap.xml'),
  };
}
