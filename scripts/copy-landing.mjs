import { cp, mkdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
await mkdir(new URL('public/', root), { recursive: true });
await Promise.all([
  cp(new URL('index.html', root), new URL('public/index.html', root)),
  cp(new URL('assets/', root), new URL('public/assets/', root), { recursive: true }),
]);
