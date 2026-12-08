import { labHomePath } from './lib/lab-host.mjs';

export default {
  async headers() {
    const noindex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];
    return ['/lab/login', '/lab/admin/:path*', '/lab/notes/:path*', '/lab/auth/:path*']
      .map((source) => ({ source, headers: noindex }));
  },
  async redirects() {
    return [{ source: '/index.html', destination: labHomePath, permanent: true }];
  },
  async rewrites() {
    return [{ source: labHomePath, destination: '/lab' }];
  },
};
