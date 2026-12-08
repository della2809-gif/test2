import { labDomainPattern, labHomePath } from './lib/lab-host.mjs';

export default {
  async headers() {
    const noindex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];
    return [
      ...['/lab/login', '/lab/admin/:path*', '/lab/notes/:path*', '/lab/auth/:path*']
        .map((source) => ({ source, headers: noindex })),
      { source: '/index.html', has: [{ type: 'host', value: labDomainPattern }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }] },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [{
        source: labHomePath,
        has: [{ type: 'host', value: labDomainPattern }],
        destination: '/lab',
      }],
      afterFiles: [{ source: labHomePath, destination: '/index.html' }],
    };
  },
};
