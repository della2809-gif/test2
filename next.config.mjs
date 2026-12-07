export default {
  async headers() {
    const noindex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];
    return ['/lab/login', '/lab/admin/:path*', '/lab/notes/:path*', '/lab/auth/:path*']
      .map((source) => ({ source, headers: noindex }));
  },
  async rewrites() {
    return [{ source: '/', destination: '/index.html' }];
  },
};
