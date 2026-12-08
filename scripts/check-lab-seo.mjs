import assert from 'node:assert/strict';
import { labCanonicalOrigin as canonical, labHomePath } from '../lib/lab-host.mjs';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:3308');
const publicPaths = [labHomePath, '/lab/articles', '/lab/challenges', '/lab/store'];
const routinePaths = ['sleep', 'meal', 'gut', 'rest'].map((slug) => `/lab/store/${slug}`);
const privatePaths = ['/lab/login', '/lab/admin', '/lab/notes'];
const samplePaths = [
  '/lab/articles/28000000-0000-4000-8000-000000000001',
  '/lab/challenges/29000000-0000-4000-8000-000000000001',
];

async function load(path, host) {
  const response = await fetch(new URL(path, base), {
    redirect: 'manual',
    // Next wraps metadata differently for crawler and browser requests.
    headers: { 'user-agent': 'Googlebot', ...(base.origin !== canonical && { host: host ?? new URL(canonical).hostname }) },
    signal: AbortSignal.timeout(20000),
  });
  return { response, body: await response.text() };
}

function tags(html, tag) {
  return [...html.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, 'gi'))].map(([, attrs]) =>
    Object.fromEntries([...attrs.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
      .map(([, key, quoted, single]) => [key.toLowerCase(), quoted ?? single])),
  );
}

function schemaTypes(html) {
  const flatten = (entry) => Array.isArray(entry) ? entry.flatMap(flatten)
    : entry && typeof entry === 'object' ? [entry, ...flatten(entry['@graph'])] : [];
  return new Set([...html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap(([, json]) => flatten(JSON.parse(json)))
    .flatMap((entry) => entry['@type'] ?? []));
}

async function checkPage(path, expectedTypes = [], canonicalPath = path) {
  const { response, body } = await load(path);
  assert.equal(response.status, 200, path);
  const head = body.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
  assert.ok(head, `${path}: document head`);
  const title = head.match(/<title>([^<]+)<\/title>/i)?.[1];
  assert.ok(title?.includes('28데이즈랩'), `${path}: page title`);
  const expectedUrl = canonical + canonicalPath;
  const links = tags(head, 'link').filter(({ rel }) => rel === 'canonical');
  assert.deepEqual(links.map(({ href }) => href), [expectedUrl], `${path}: one canonical URL`);
  const meta = tags(head, 'meta');
  assert.ok(meta.some(({ name, content }) => name === 'description' && content?.trim()), `${path}: search description`);
  for (const property of ['og:title', 'og:description', 'og:image']) {
    assert.ok(meta.some((tag) => tag.property === property && tag.content?.trim()), `${path}: ${property}`);
  }
  assert.ok(meta.some(({ property, content }) => property === 'og:url' && content === expectedUrl), `${path}: Open Graph URL`);
  const types = schemaTypes(body);
  for (const type of expectedTypes) assert.ok(types.has(type), `${path}: JSON-LD ${type}`);
  return title;
}

async function checkSitemap() {
  const { response, body } = await load('/sitemap.xml');
  assert.equal(response.status, 200, '/sitemap.xml');
  const urls = [...body.matchAll(/<loc>([^<]+)<\/loc>/gi)].map(([, url]) => new URL(url));
  const paths = urls.map(({ pathname }) => pathname);
  for (const path of [...publicPaths, ...routinePaths]) assert.ok(paths.includes(path), `sitemap: missing ${path}`);
  assert.ok(urls.every((url) => url.origin === canonical && !url.search && !url.hash), 'sitemap contains noncanonical URLs');
  assert.equal(new Set(paths).size, paths.length, 'sitemap contains duplicate URLs');
  assert.ok(!paths.includes('/lab'), 'sitemap includes the noncanonical home alias');
  assert.ok(!paths.some((path) => privatePaths.includes(path) || /\/(?:28000000|29000000)-0000-4000-8000-00000000000[1-3]$/.test(path)),
    'sitemap contains private or preview URLs');
  return paths;
}

async function checkRobots() {
  const { response, body } = await load('/robots.txt');
  assert.equal(response.status, 200, '/robots.txt');
  assert.match(body, /^user-agent:/im);
  if (base.origin === canonical) {
    assert.ok(body.includes(`Sitemap: ${canonical}/sitemap.xml`), 'robots.txt: canonical sitemap URL');
    assert.doesNotMatch(body, /^disallow:\s*\/\s*$/im, 'robots.txt: production is fully disallowed');
  }
}

async function checkPrivate(path) {
  const { response } = await load(path);
  assert.ok(path === '/lab/login' ? response.status === 200 : [301, 302, 303, 307, 308].includes(response.status),
    `${path}: expected sign-in or redirect, got ${response.status}`);
  assert.match(response.headers.get('x-robots-tag') ?? '', /\bnoindex\b/i, `${path}: X-Robots-Tag`);
}

async function checkPreview(path) {
  const { response, body } = await load(path);
  if (response.status === 404) return;
  assert.equal(response.status, 200, path);
  assert.match([response.headers.get('x-robots-tag'), ...tags(body, 'meta')
    .filter(({ name }) => name === 'robots').map(({ content }) => content)].join(' '), /\bnoindex\b/i, path);
  assert.ok(!['BlogPosting', 'Article'].some((type) => schemaTypes(body).has(type)), `${path}: preview article schema`);
}

const checks = {
  'Public metadata and structured data': async () => {
    const titles = await Promise.all([...publicPaths, ...routinePaths].map((path) => checkPage(path,
      path === labHomePath ? ['WebSite', 'Organization']
        : routinePaths.includes(path) ? ['WebPage', 'BreadcrumbList'] : [])));
    assert.equal(new Set(titles).size, titles.length, 'public titles must be distinct');
  },
  'Home alias and domain isolation': async () => {
    await checkPage('/lab', ['WebSite', 'Organization'], labHomePath);
    const { body: home } = await load(labHomePath);
    for (const marker of ['28데이즈랩은', '새로운 아티클', '28일 루틴프로그램', '카카오톡으로 소식 받기']) {
      assert.ok(home.includes(marker), 'Missing Lab home content: ' + marker);
    }
    assert.match(home, /<a class="lab-logo" href="\/">/);
    const landing = await load('/index.html');
    assert.equal(landing.response.status, 200);
    assert.match(landing.body, /<title>ZIGULAB/);
    assert.match(landing.response.headers.get('x-robots-tag') ?? '', /noindex/);
    if (base.origin !== canonical) {
      const apex = await load(labHomePath, '28dayslab.space');
      assert.equal(apex.response.status, 200);
      assert.match(apex.body, /<a class="lab-logo" href="\/">/);
      for (const host of ['localhost', 'test2-nine-rouge.vercel.app', '28dayslab.space.example.test']) {
        const other = await load(labHomePath, host);
        assert.equal(other.response.status, 200, host);
        assert.match(other.body, /<title>ZIGULAB/, host);
      }
    }
  },
  'Canonical sitemap': checkSitemap,
  'Crawler rules': checkRobots,
  'Private routes': () => Promise.all(privatePaths.map(checkPrivate)),
  'Preview isolation': () => Promise.all(samplePaths.map(checkPreview)),
  'Unknown program': async () => {
    const { response } = await load('/lab/store/not-a-program');
    assert.equal(response.status, 404);
  },
};

await Promise.all(Object.entries(checks).map(async ([name, check]) => {
  try {
    await check();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}: ${error.message}`, error.cause ?? '');
    process.exitCode = 1;
  }
}));
