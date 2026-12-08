import { cp, mkdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
await mkdir(new URL('public/', root), { recursive: true });
await cp(new URL('assets/', root), new URL('public/assets/', root), { recursive: true });
