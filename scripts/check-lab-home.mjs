import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const host = '127.0.0.1';
const root = fileURLToPath(new URL('../', import.meta.url));
const lease = createServer().listen(0, host);
await once(lease, 'listening');
const port = lease.address().port;
await new Promise((resolve) => lease.close(resolve));
const origin = 'http://' + host + ':' + port;
const app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', host, '--port', String(port)], {
  cwd: root, stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true,
  env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '' },
});
app.stdout.resume();
try {
  let ready = false;
  for (let i = 0; i < 50 && app.exitCode === null; i++) {
    try {
      if ((await fetch(origin + '/robots.txt')).ok) { ready = true; break; }
    } catch { /* server warming up */ }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert.ok(ready, 'Next.js did not start. Run npm run build first.');
  const check = spawn(process.execPath, ['scripts/check-lab-seo.mjs', origin], { cwd: root, stdio: 'inherit', windowsHide: true });
  const [exitCode] = await once(check, 'exit');
  assert.equal(exitCode, 0);
} finally {
  if (app.exitCode === null) {
    const stopped = once(app, 'exit');
    app.kill();
    await stopped;
  }
}
