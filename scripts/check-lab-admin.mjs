import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { youtubeIdFromUrl, youtubeVideo } from '../lib/lab-youtube.mjs';
import { postSearchFilter, searchInput } from '../lib/lab-search.mjs';
import { inlineImageMarker, inlineImages, insertInlineImage } from '../lib/lab-inline-images.mjs';

// Local-only smoke test: all accounts, sessions, and writes exist in this fixture.
// Prerequisite: npm run build. The script never contacts a real Supabase project.
const host = '127.0.0.1';
const root = fileURLToPath(new URL('../', import.meta.url));
const postId = '31000000-0000-4000-8000-000000000001';
const newPostId = '31000000-0000-4000-8000-000000000002';
const sleepPostId = '31000000-0000-4000-8000-000000000003';
const draftRoutineId = '31000000-0000-4000-8000-000000000004';
const challengeId = '31000000-0000-4000-8000-000000000005';
const imageFile = (id) => `34000000-0000-4000-8000-00000000000${id}.png`;
const [articleImage, sleepImage, draftImage, challengeImage, replacementImage] = [1, 2, 3, 4, 5].map(imageFile);
const [articleInline, sleepInline, draftInline, challengeInline] = [6, 7, 8, 9].map(imageFile);
const imageBytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==', 'base64');
const imageUrl = (name) => `/lab/post-images/${name}`;
const storyVideoId = 'M7lc1UVf-VE';
const challengeVideoId = 'aqz-KE-bpKQ';
const sleepVideoId = 'jNQXAC9IVRw';
const draftVideoId = 'z9Uz1icjwrM';
const videoLink = 'https://youtu.be/' + storyVideoId + '?si=example';
const sleepPostTitle = '수면리듬 안내 테스트';
const sleepBody = '관리자에서 게시한 수면 루틴 본문입니다.';
const draftRoutineBody = '이 루틴의 미공개 초안 본문입니다.';
const sleepCheckout = 'https://www.usana.com/s/test-example-checkout';
const seededTitle = '저장된 생활습관 아티클';
let hiddenMenu = '';
const sharedKeyword = '라벤더';
const rows = [{
  id: postId, section: 'articles', title: seededTitle, body: '일상에서 작은 실천을 하나씩 기록합니다. ' + '앞 문장. '.repeat(28) + '라벤더 향을 기록할 때는 3.5로 표시합니다.',
  checkout_url: null, published: true, created_at: '2026-12-01T00:00:00Z',
  image_path: articleImage, image_alt: '작은 실천 사진',
}, {
  id: sleepPostId, section: 'store', title: sleepPostTitle, body: sleepBody,
  checkout_url: sleepCheckout, routine_slug: 'sleep', published: true, created_at: '2026-12-02T00:00:00Z',
  image_path: sleepImage, image_alt: '수면 프로그램 사진',
  youtube_id: sleepVideoId,
}, {
  id: draftRoutineId, section: 'store', title: '식사 루틴 초안', body: draftRoutineBody,
  checkout_url: 'https://www.usana.com/s/test-draft-checkout', routine_slug: 'meal', published: false, created_at: '2026-12-03T00:00:00Z',
  image_path: draftImage, image_alt: '',
  youtube_id: draftVideoId,
}, {
  id: challengeId, section: 'challenges', title: '함께 걷기', body: '하루 한 번 걷기를 기록해 보세요.',
  published: true, created_at: '2026-12-04T00:00:00Z', image_path: challengeImage, image_alt: '동네 산책 사진',
  youtube_id: challengeVideoId,
}];
for (const [id, image] of [[sleepPostId, sleepInline], [draftRoutineId, draftInline], [challengeId, challengeInline]]) {
  const row = rows.find((row) => row.id === id);
  row.body += '\n\n' + inlineImageMarker(image, '본문 사진 설명') + '\n\n사진 다음 문단입니다.';
}
const encode = (data) => Buffer.from(JSON.stringify(data)).toString('base64url');
const accounts = ['admin', 'member'].map((role, i) => {
  const user = {
    id: `32000000-0000-4000-8000-00000000000${i + 1}`, email: `${role}@example.test`,
    aud: 'authenticated', role: 'authenticated', is_anonymous: false,
    app_metadata: { provider: 'email' }, user_metadata: {}, created_at: '2026-12-01T00:00:00Z',
  };
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: user.id, exp, amr: [{ method: 'password' }] })}.Zml4dHVyZQ`;
  return { role, user, token, cookie: `sb-127-auth-token=base64-${encode({
    access_token: token, refresh_token: 'fixture', expires_at: exp, user,
  })}` };
});
const [admin, member] = accounts;
const oauthAdmin = (() => {
  const user = { ...admin.user, app_metadata: { provider: 'kakao' } };
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: user.id, exp, amr: [{ method: 'oauth' }] })}.Zml4dHVyZQ`;
  return { role: 'oauthAdmin', user, token, cookie: `sb-127-auth-token=base64-${encode({
    access_token: token, refresh_token: 'fixture', expires_at: exp, user,
  })}` };
})();
const memberRows = Array.from({ length: 51 }, (_, index) => ({
  member_id: `33000000-0000-4000-8000-${String(51 - index).padStart(12, '0')}`,
  joined_at: '2026-12-08T12:00:00.123456+00:00',
  email: 'must-not-render@example.test',
}));
const memberRequests = [];
const writes = [];
const bookmarks = new Map();

async function fixture(req, res) {
  const { pathname, searchParams: query } = new URL(req.url, `http://${host}`);
  const current = [...accounts, oauthAdmin].find(({ token }) => req.headers.authorization === `Bearer ${token}`);
  const send = (data, status = 200) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };
  if (pathname === '/auth/v1/user') return current ? send(current.user) : send({ message: 'Not authenticated' }, 401);
  if (pathname === '/auth/v1/token' && query.get('grant_type') === 'pkce') {
    return send({ access_token: member.token, refresh_token: 'fixture', expires_in: 3600, token_type: 'bearer', user: member.user });
  }
  if (pathname === '/rest/v1/lab_article_bookmarks') {
    if (!current) return send({ code: '42501' }, 403);
    const list = bookmarks.get(current.user.id) ?? new Set();
    if (req.method === 'POST') {
      let body = '';
      for await (const chunk of req) body += chunk;
      const record = JSON.parse(body);
      if (record.user_id !== current.user.id || !rows.some((row) => row.id === record.post_id && row.section === 'articles' && row.published)) {
        return send({ code: '42501' }, 403);
      }
      list.add(record.post_id);
      bookmarks.set(current.user.id, list);
      return send([], 201);
    }
    assert.equal(query.get('user_id'), 'eq.' + current.user.id);
    if (req.method === 'DELETE') {
      list.delete(query.get('post_id').slice(3));
      return send([]);
    }
    if (query.get('select') === 'post_id') return send([...list].filter((id) => query.get('post_id') === 'eq.' + id).map((post_id) => ({ post_id })));
    assert.equal(query.get('post.section'), 'eq.articles');
    assert.equal(query.get('post.published'), 'eq.true');
    return send(rows.filter((row) => list.has(row.id) && row.published && row.section === 'articles')
      .map((row) => ({ post_id: row.id, post: { title: row.title } })));
  }
  if (pathname === '/rest/v1/lab_admins') return send(current?.role === 'admin' ? [{ user_id: current.user.id }] : []);
  if (pathname === '/rest/v1/lab_menu') return send([
    { id: 'articles', section: 'articles', label: '아티클' }, { id: 'challenges', section: 'challenges', label: '챌린지' },
    { id: 'store', section: 'store', label: '스토어' }, { id: 'notes', section: 'notes', label: '마이노트' },
  ].filter(({ section }) => section !== hiddenMenu));
  const media = pathname.match(/^\/storage\/v1\/object\/(info\/)?lab-post-images\/([^/]+)$/);
  if (media) {
    const [, info, file] = media;
    if (![articleImage, sleepImage, draftImage, challengeImage, replacementImage, articleInline, sleepInline, draftInline, challengeInline].includes(file)
      || !(current?.role === 'admin' || rows.some((row) => row.published && (row.image_path === file
        || ((row.section !== 'store' || row.routine_slug) && inlineImages(row.body).some((image) => image.path === file)))))) {
      return send({ statusCode: '404', message: 'Object not found' }, 404);
    }
    if (info) return send({ id: file, name: file });
    res.writeHead(200, { 'Content-Type': 'image/png' });
    return res.end(imageBytes);
  }
  if (pathname === '/rest/v1/rpc/lab_list_members') {
    let body = '';
    for await (const chunk of req) body += chunk;
    const cursor = JSON.parse(body);
    memberRequests.push({ role: current?.role, cursor });
    if (current?.role !== 'admin') return send({ code: '42501' }, 403);
    const remaining = cursor.before_member_id
      ? memberRows.filter(({ member_id }) => member_id < cursor.before_member_id) : memberRows;
    return send(remaining);
  }
  if (pathname !== '/rest/v1/lab_posts') return send([]);
  if (query.has('or')) {
    assert.equal(current, undefined, 'Search must always use the public role, even for a signed in administrator');
    assert.equal(query.get('published'), 'eq.true');
    const permitted = query.get('section')?.slice(4, -1).split(',');
    assert.ok(permitted?.length && !permitted.includes('notes'));
    const actualFilter = query.get('or');
    const terms = [...actualFilter.matchAll(/title\.imatch\.("(?:\\.|[^"\\])*")/g)]
      .map(([, value]) => value.slice(1, -1).replace(/\\([\\"])/g, '$1'));
    assert.ok(terms.length);
    const relevant = rows.filter(({ title, body, section, routine_slug, published }) =>
      published && permitted.includes(section) && (section !== 'store' || ['sleep', 'meal', 'gut', 'rest'].includes(routine_slug))
      && terms.every((t) => new RegExp(t, 'iu').test(title) || new RegExp(t, 'iu').test(body)));
    const offset = Number(query.get('offset') || 0);
    return send(relevant.slice(offset, offset + Number(query.get('limit') || 13)));
  }
  const matchingRows = rows.filter(({ id, section, published, routine_slug }) =>
    (!query.has('id') || query.get('id') === `eq.${id}`)
    && (!query.has('section') || query.get('section') === `eq.${section}`)
    && (!query.has('routine_slug') || (query.get('routine_slug') === 'not.is.null'
      ? Boolean(routine_slug) : query.get('routine_slug') === `eq.${routine_slug}`))
    && (current?.role === 'admin' || published)
    && (!query.has('published') || published));
  if (req.method === 'PATCH' || req.method === 'POST') {
    if (current?.role !== 'admin') return send({ message: 'Only admins may edit fixture posts' }, 403);
    let body = '';
    for await (const chunk of req) body += chunk;
    const update = JSON.parse(body);
    if (req.method === 'POST') {
      const id = newPostId;
      rows.push({ id, ...update, created_at: '2026-12-07T00:00:00Z' });
      writes.push({ id, update });
      return send([{ id }], 201);
    }
    writes.push({ id: query.get('id'), section: query.get('section'), update });
    for (const row of matchingRows) Object.assign(row, update);
    return send(matchingRows.map(({ id }) => ({ id })));
  }
  return send(matchingRows.map((row) => Object.fromEntries(
    (query.get('select') ?? '*').split(',').map((key) => [key, row[key]]),
  )));
}

async function listen(server) {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, host, resolve);
  });
  return server.address().port;
}

const stub = createServer((req, res) => fixture(req, res).catch((error) => {
  console.error('Fixture error:', error.message);
  if (!res.headersSent) res.writeHead(500);
  res.end();
}));
let app;
try {
  for (const url of [
    videoLink, `https://www.youtube.com/watch?v=${storyVideoId}&t=10`,
    `youtube.com/shorts/${storyVideoId}`, `https://m.youtube.com/live/${storyVideoId}`,
    `https://www.youtube-nocookie.com/embed/${storyVideoId}`,
  ]) assert.equal(youtubeIdFromUrl(url), storyVideoId);
  for (const url of [
    `https://www.youtube.com.example.test/watch?v=${storyVideoId}`, `https://youtube.com@example.test/watch?v=${storyVideoId}`,
    `javascript:${storyVideoId}`, 'https://youtube.com/playlist?list=abc', 'https://youtu.be/too-short',
  ]) assert.equal(youtubeIdFromUrl(url), null);
  console.log('PASS individual YouTube URLs normalize to a validated ID; other hosts and playlists are rejected');
  const dbPort = await listen(stub);
  const heldPort = createServer();
  const appPort = await listen(heldPort);
  await new Promise((resolve) => heldPort.close(resolve));
  const origin = `http://${host}:${appPort}`;
  app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', host, '--port', String(appPort)], {
    cwd: root, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
    env: { ...process.env, LAB_SITE_URL: origin, NEXT_PUBLIC_SUPABASE_URL: `http://${host}:${dbPort}`,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'local-fixture', LAB_ARTICLE_PREVIEW: 'false' },
  });
  app.stderr.pipe(process.stderr);
  const check = (path, account, options = {}) => fetch(new URL(path, origin), {
    ...options, redirect: 'manual', signal: AbortSignal.timeout(7000),
    headers: { ...options.headers, ...(account ? { cookie: account.cookie } : {}) },
  });
  let ready;
  for (let i = 0; i < 40 && !ready && app.exitCode === null; i++) {
    ready = await check('/robots.txt').catch(() => null);
    if (!ready) await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.ok(ready, 'Local Next.js server did not start. Run npm run build first.');

  const search = (value, account) => check('/lab/search?' + new URLSearchParams({ q: value }), account);
  const byBody = await search(sharedKeyword + ' 생활습관');
  assert.equal(byBody.status, 200);
  const byBodyHtml = await byBody.text();
  assert.match(byBodyHtml, /<mark>라벤더<\/mark>/);
  assert.match(byBodyHtml, /<mark>생활습관<\/mark>/);
  assert.ok(byBodyHtml.includes(`href="/lab/articles/${postId}"`));
  assert.match(byBodyHtml, /name="robots" content="noindex, follow"/);
  assert.ok(byBodyHtml.includes('action="/lab/search"'));
  assert.match(await (await search('3.5')).text(), /<mark>3\.5<\/mark>/);
  assert.match(await (await search('라벤더 없는말')).text(), /검색 결과가 없어요/);
  assert.match(await (await search('미공개 초안', admin)).text(), /검색 결과가 없어요/);
  assert.match(await (await search('수면 루틴 본문')).text(), /href="\/lab\/store\/sleep"/);
  hiddenMenu = 'store';
  assert.match(await (await search('수면 루틴 본문')).text(), /검색 결과가 없어요/);
  hiddenMenu = '';
  assert.match(await (await search('***')).text(), /글자나 숫자/);
  const literal = postSearchFilter(searchInput('쉼")').terms, ['rest']);
  assert.ok(literal.includes('imatch.') && !literal.includes('쉼")'));
  console.log('PASS accessible search form, title/body matching and highlighting, public results, hidden-menu exclusion and safe text filters');

  const memberLogin = await check('/lab/login');
  assert.equal(memberLogin.status, 200);
  const memberLoginHtml = await memberLogin.text();
  const loginAction = memberLoginHtml.match(/name="(\$ACTION_ID_[a-f\d]+)"/)?.[1];
  assert.ok(loginAction, 'Missing member login form action');
  const loginForm = new FormData();
  loginForm.set(loginAction, '');
  const loginStart = await check('/lab/login', null, { method: 'POST', body: loginForm, headers: { Origin: origin } });
  assert.equal(loginStart.status, 303);
  const loginTarget = new URL(loginStart.headers.get('location'));
  assert.equal(loginTarget.origin, `http://${host}:${dbPort}`);
  assert.equal(loginTarget.pathname, '/auth/v1/authorize');
  assert.equal(loginTarget.searchParams.get('provider'), 'kakao');
  assert.equal(loginTarget.searchParams.get('redirect_to'), `${origin}/lab/auth/callback`);
  assert.deepEqual(loginTarget.searchParams.getAll('scope'), ['']);
  assert.ok(!loginTarget.searchParams.has('scopes'), 'Do not append default Kakao consent items');
  assert.equal(loginTarget.searchParams.get('code_challenge_method'), 's256');
  assert.ok(loginTarget.searchParams.get('code_challenge'));
  assert.ok(loginStart.headers.getSetCookie().some((cookie) => cookie.startsWith('sb-127-auth-token-code-verifier=')));
  console.log('PASS member Kakao login requests no additional scopes and retains PKCE');

  const articlePath = `/lab/articles/${postId}`;
  const guestArticle = await (await check(articlePath)).text();
  assert.match(guestArticle, /class="lab-detail-actions"/);
  assert.ok(guestArticle.includes(`/lab/login?article=${postId}`));
  const forBookmark = await (await check(`/lab/login?article=${postId}`)).text();
  assert.ok(forBookmark.includes('로그인 후 읽던 글로 돌아옵니다'));
  const bookmarkLogin = new FormData();
  bookmarkLogin.set(loginAction, '');
  bookmarkLogin.set('article', postId);
  const redirectToProvider = await check('/lab/login', null, { method: 'POST', body: bookmarkLogin, headers: { Origin: origin } });
  assert.equal(redirectToProvider.status, 303);
  const oauthCookies = redirectToProvider.headers.getSetCookie();
  assert.ok(oauthCookies.some((cookie) => cookie.startsWith('lab-bookmark-return=' + postId)));
  const callback = await check('/lab/auth/callback?code=fixture', null, { headers: { cookie: oauthCookies
    .filter((cookie) => /^(lab-bookmark-return|sb-127-auth-token-code-verifier)=/.test(cookie)).map((cookie) => cookie.split(';')[0]).join('; ') } });
  assert.equal(new URL(callback.headers.get('location'), origin).pathname, articlePath);
  assert.match(callback.headers.getSetCookie().join(';'), /lab-bookmark-return=;/);

  const notes = '/lab/notes';
  assert.equal((await check(notes)).headers.get('location'), '/lab/login');
  assert.match(await (await check(notes, member)).text(), /아티클 즐겨찾기/);
  const memberArticle = await (await check(articlePath, member)).text();
  const formForBookmark = memberArticle.match(/<form\b[^>]*class="lab-bookmark-form"[^>]*>[\s\S]*?<\/form>/)?.[0];
  assert.ok(formForBookmark);
  assert.match(formForBookmark, /aria-pressed="false"/);
  const sendBookmark = (account, intent, id = postId) => {
    const data = new FormData();
    for (const [tag] of formForBookmark.matchAll(/<input\b[^>]*>/g)) {
      const name = tag.match(/\bname="(\$ACTION_[^"]+)"/)?.[1];
      const value = tag.match(/\bvalue="([^"]*)"/)?.[1] ?? '';
      if (name) data.append(name, value.replace(/&quot;|&amp;|&#x27;|&lt;|&gt;/g,
        (entity) => ({ '&quot;': '"', '&amp;': '&', '&#x27;': "'", '&lt;': '<', '&gt;': '>' })[entity]));
    }
    assert.ok([...data].length);
    data.set('post_id', id);
    data.set('intent', intent);
    return check(articlePath, account, { method: 'POST', body: data, headers: { Origin: origin } });
  };
  assert.equal(bookmarks.size, 0);
  assert.match(await (await sendBookmark(member, 'save', challengeId)).text(), /즐겨찾기를 변경하지 못했어요/);
  assert.equal((await sendBookmark(member, 'save')).status, 200);
  assert.equal((await sendBookmark(member, 'save')).status, 200);
  assert.equal(bookmarks.get(member.user.id).size, 1);
  assert.match(await (await check(articlePath, member)).text(), /aria-pressed="true"/);
  assert.ok((await (await check(notes, member)).text()).includes(seededTitle));
  assert.ok(!(await (await check(notes, admin)).text()).includes(seededTitle));
  rows[0].published = false;
  assert.ok(!(await (await check(notes, member)).text()).includes(seededTitle));
  rows[0].published = true;
  assert.equal((await sendBookmark(member, 'remove')).status, 200);
  assert.ok(!(await (await check(notes, member)).text()).includes(seededTitle));
  console.log('PASS guest share and login return, member-only private bookmarks, duplicate protection, unpublishing and removal');

  const memberAdminPath = '/lab/admin?view=members';
  for (const account of [null, member, oauthAdmin]) {
    const denied = await check(memberAdminPath, account);
    assert.equal(denied.status, 307);
    assert.equal(denied.headers.get('location'), '/lab/login?target=admin');
    assert.ok(!(await denied.text()).includes(memberRows[0].member_id));
  }
  assert.deepEqual(memberRequests, [], 'Non-admin views must not query the member list');
  const membersFirst = await check(memberAdminPath, admin);
  assert.equal(membersFirst.status, 200);
  assert.match(membersFirst.headers.get('cache-control'), /no-store/);
  const membersFirstHtml = await membersFirst.text();
  assert.ok(membersFirstHtml.includes('가입 회원 목록') && membersFirstHtml.includes(memberRows[0].member_id));
  assert.ok(!membersFirstHtml.includes(memberRows.at(-1).member_id));
  assert.ok(!membersFirstHtml.includes(memberRows[0].email));
  const nextMemberUrl = membersFirstHtml.match(/href="([^"]+)">다음 50명/)?.[1].replaceAll('&amp;', '&');
  assert.ok(nextMemberUrl, 'The first 50 members must link to the next page');
  const membersNext = await check(nextMemberUrl, admin);
  assert.equal(membersNext.status, 200);
  const membersNextHtml = await membersNext.text();
  assert.ok(membersNextHtml.includes(memberRows.at(-1).member_id) && !membersNextHtml.includes('다음 50명'));
  assert.deepEqual(memberRequests, [{ role: 'admin', cursor: {} }, {
    role: 'admin', cursor: { before_joined_at: memberRows[49].joined_at, before_member_id: memberRows[49].member_id },
  }]);
  console.log('PASS password admin can read paginated member metadata; non-admin and OAuth sessions denied');

  for (const [category, marker] of [
    ['articles', '검색·공유 텍스트 미리보기'],
    ['challenges', '검색·공유 텍스트 미리보기'],
    ['store', '스토어 상품 내용 미리보기'],
  ]) {
    const res = await check(`/lab/admin?view=${category}&new=1`, admin);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /SEO·AEO·GEO 작성 도우미/);
    assert.ok(html.includes(marker), `Missing ${category} preview`);
    assert.ok(html.includes(`name="section" value="${category}"`));
    assert.equal(html.includes('name="checkout_url"'), category === 'store');
    assert.match(html, /초안 저장/);
    assert.match(html, /공개 게시/);
    assert.match(html, /글 대표 이미지 \(선택\)/);
    assert.match(html, /1600×900px/);
    assert.match(html, /type="file"/);
    assert.match(html, /name="image_path"/);
    assert.match(html, /name="youtube_url"/);
    assert.match(html, /본문에 이미지 넣기/);
  }
  console.log('PASS category editors and preview modes');

  const editorPath = `/lab/admin?view=articles&edit=${postId}`;
  const editing = await check(editorPath, admin);
  assert.equal(editing.status, 200);
  const editHtml = await editing.text();
  assert.ok(editHtml.includes(`name="title" value="${seededTitle}"`), 'Saved title is not in the editor');
  assert.ok(editHtml.includes('현재 공개 글 보기'), 'Published article link is missing');
  assert.ok(editHtml.includes(`${imageUrl(articleImage)}?preview=1`));
  assert.ok(editHtml.includes('name="image_alt"'));

  // Submit the same progressive-enhancement form a browser receives with JS disabled.
  function actionData(html, values) {
    const editForm = html.match(/<form\b[^>]*class="admin-post-editor"[^>]*>[\s\S]*?<\/form>/)?.[0];
    assert.ok(editForm, 'Editor form not found');
    const actionFields = [...editForm.matchAll(/<input\b[^>]*>/g)].map(([tag]) =>
      [tag.match(/\bname="([^"]+)"/)?.[1], tag.match(/\bvalue="([^"]*)"/)?.[1] ?? '']);
    const form = new FormData();
    for (const [name, value] of actionFields) {
      if (name?.startsWith('$ACTION_')) form.append(name, value.replace(/&quot;|&amp;|&#x27;|&lt;|&gt;/g,
        (entity) => ({ '&quot;': '"', '&amp;': '&', '&#x27;': "'", '&lt;': '<', '&gt;': '>' })[entity]));
    }
    assert.ok([...form].length, 'React form action fields not found');
    for (const [key, value] of Object.entries(values)) form.set(key, value);
    return form;
  }
  const postForm = (path, account, html, values) =>
    check(path, account, { method: 'POST', body: actionData(html, values), headers: { origin } });
  const submit = (account, overrides) => postForm(editorPath, account, editHtml, {
    id: postId, section: 'articles', title: '수정한 검색 제목',
    body: '첫 문단에서 독자의 질문에 답합니다.', intent: 'draft', ...overrides,
  });
  const invalidImage = await submit(admin, { image_path: 'https://example.test/not-an-upload.png' });
  assert.equal(invalidImage.status, 200);
  assert.equal(writes.length, 0, 'A foreign URL must not be written as an image path');
  const invalidVideo = await submit(admin, { youtube_url: 'https://example.test/watch?v=' + storyVideoId });
  assert.equal(invalidVideo.status, 200);
  assert.match(await invalidVideo.text(), /유튜브 동영상의 공유 링크를 입력해 주세요/);
  assert.equal(writes.length, 0);
  const originalBody = '첫 문단에서 독자의 질문에 답합니다.\n\n마지막 문단입니다.';
  const withInline = insertInlineImage(originalBody, 4, articleInline, '기록한 수면 일기').body;
  assert.deepEqual(inlineImages(withInline).map(({ path }) => path), [articleInline]);
  const unmatched = await submit(admin, { body: originalBody + '\n' + inlineImageMarker(imageFile(0), '없는 이미지') });
  assert.match(await unmatched.text(), /업로드한 이미지를 확인하지 못했습니다/);
  assert.equal(writes.length, 0);
  const saved = await submit(admin, { body: withInline, image_path: replacementImage, image_alt: '저녁 습관 사진', youtube_url: videoLink });
  assert.equal(saved.status, 303, (await saved.text()).slice(0, 150));
  assert.match(saved.headers.get('location') ?? '', /result=draft/);
  assert.deepEqual(writes, [{ id: `eq.${postId}`, section: 'eq.articles', update: {
    title: '수정한 검색 제목', body: withInline, checkout_url: null, published: false,
    image_path: replacementImage, image_alt: '저녁 습관 사진',
    youtube_id: storyVideoId,
  } }]);
  const reloaded = await check(editorPath, admin);
  const reloadedHtml = await reloaded.text();
  assert.ok(reloadedHtml.includes('name="title" value="수정한 검색 제목"'));
  assert.ok(reloadedHtml.includes(youtubeVideo(storyVideoId).watch));
  assert.equal((await check(`/lab/articles/${postId}`)).status, 404, 'Draft video must not be rendered');
  assert.equal((await check(imageUrl(articleImage))).status, 404);
  assert.equal((await check(imageUrl(replacementImage))).status, 404);
  assert.equal((await check(imageUrl(articleInline))).status, 404);
  assert.equal((await check(imageUrl(draftInline))).status, 404);
  assert.equal((await check(`${imageUrl(articleInline)}?preview=1`, admin)).status, 200);
  assert.ok(reloadedHtml.includes(`${imageUrl(articleInline)}?preview=1`));
  assert.equal((await check(imageUrl(replacementImage), admin)).status, 404, 'Normal URLs use the public role');
  for (const account of [null, member, oauthAdmin]) {
    assert.equal((await check(`${imageUrl(replacementImage)}?preview=1`, account)).status, 404);
  }
  const privateImage = await check(`${imageUrl(replacementImage)}?preview=1`, admin);
  assert.equal(privateImage.status, 200);
  assert.match(privateImage.headers.get('cache-control'), /private, no-store/);
  assert.equal(privateImage.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await privateImage.arrayBuffer()), imageBytes);
  console.log('PASS saved article loads and draft edit persists');

  const unfinished = await submit(admin, { intent: 'publish', body: '[작성할 내용]' });
  assert.equal(unfinished.status, 200);
  assert.match(await unfinished.text(), /본문의 \[작성할 내용\]을 모두 채운 뒤 게시해 주세요/);
  assert.equal(writes.length, 1, 'An unfinished template must not be published');
  const published = await submit(admin, { intent: 'publish', body: withInline });
  assert.equal(published.status, 303);
  assert.match(published.headers.get('location') ?? '', /result=published/);
  assert.equal(writes.length, 2);
  assert.equal(writes[1].update.published, true);
  const publicPage = await check(`/lab/articles/${postId}`);
  assert.equal(publicPage.status, 200);
  const publicHtml = await publicPage.text();
  assert.match(publicHtml, /수정한 검색 제목/);
  assert.match(publicHtml, /alt="저녁 습관 사진"/);
  const inlineRendered = publicHtml.indexOf(`<img src="${imageUrl(articleInline)}" alt="기록한 수면 일기"`);
  assert.ok(inlineRendered > publicHtml.indexOf('<p>첫 문단에서 독자의 질문에 답합니다.</p>'));
  assert.ok(publicHtml.indexOf('<p>마지막 문단입니다.</p>') > inlineRendered);
  assert.equal((await check(imageUrl(articleInline))).status, 200);
  assert.ok(!(await (await check('/lab/articles')).text()).includes('[[사진:'));
  assert.ok(!(await (await search('마지막 문단')).text()).includes(articleInline));
  assert.ok(publicHtml.includes('class="lab-youtube-frame"') && publicHtml.includes(youtubeVideo(storyVideoId).embed.replaceAll('&', '&amp;')));
  assert.ok(!publicHtml.includes(`href="${youtubeVideo(storyVideoId).watch}"`) && !publicHtml.includes('YouTube에서 보기'));
  assert.ok(!publicHtml.includes('autoplay=1'));
  const publicImage = await check(imageUrl(replacementImage));
  assert.equal(publicImage.status, 200);
  assert.match(publicImage.headers.get('cache-control'), /no-store/);
  assert.equal((await check(imageUrl(draftImage))).status, 404);
  console.log('PASS unfinished template blocked and completed content publishes');

  for (const account of [undefined, member]) {
    const denied = await check(editorPath, account);
    assert.equal(denied.status, 307);
    assert.equal(denied.headers.get('location'), '/lab/login?target=admin');
    const deniedSave = await submit(account);
    assert.ok([303, 307].includes(deniedSave.status));
    assert.match(deniedSave.headers.get('location') ?? '', /\/lab\/login\?target=admin/);
  }
  assert.equal(writes.length, 2);
  console.log('PASS anonymous and member read/write access denied');

  const newPath = '/lab/admin?view=articles&new=1';
  const newEditor = await check(newPath, admin);
  assert.equal(newEditor.status, 200);
  const created = await postForm(newPath, admin, await newEditor.text(), {
    section: 'articles', title: '새 초안', body: '공개 전 점검입니다.', intent: 'draft',
  });
  assert.equal(created.status, 303);
  assert.match(created.headers.get('location') ?? '', new RegExp(`edit=${newPostId}&result=draft`));
  assert.equal(writes.length, 3);
  assert.equal(writes[2].update.published, false);
  assert.equal((await check(`/lab/articles/${newPostId}`)).status, 404);
  console.log('PASS new article saves as a private draft');

  const routineEditorPath = `/lab/admin?view=store&edit=${sleepPostId}`;
  const routineEditor = await check(routineEditorPath, admin);
  assert.equal(routineEditor.status, 200);
  const routineEditorHtml = await routineEditor.text();
  assert.match(routineEditorHtml, /<select[^>]*name="routine_slug"/);
  const selected = [...routineEditorHtml.matchAll(/<option\b[^>]*>/g)]
    .some(([option]) => option.includes('value="sleep"') && /\sselected(?:=""|\s|>)/.test(option));
  assert.ok(selected, 'Assigned routine is selected in the admin editor');

  const sleepPage = await check('/lab/store/sleep');
  assert.equal(sleepPage.status, 200);
  const sleepHtml = await sleepPage.text();
  assert.ok(sleepHtml.includes(sleepPostTitle) && sleepHtml.includes(sleepBody));
  assert.ok(sleepHtml.includes(imageUrl(sleepImage)));
  assert.ok(sleepHtml.includes(imageUrl(sleepInline)));
  assert.equal((await check(imageUrl(sleepInline))).status, 200);
  assert.ok(sleepHtml.includes(youtubeVideo(sleepVideoId).embed.replaceAll('&', '&amp;')));
  assert.ok(!sleepHtml.includes('YouTube에서 보기'));
  assert.ok(sleepHtml.includes(`href="${sleepCheckout}"`), 'The published post checkout is linked');
  assert.ok(sleepHtml.includes(`href="${sleepCheckout}" target="_blank" rel="noopener noreferrer"`));
  assert.match(sleepHtml, /class="lab-detail-actions"/);
  assert.doesNotMatch(sleepHtml, /lab-bookmark-form/);
  for (const slug of ['meal', 'rest']) {
    const otherPage = await check(`/lab/store/${slug}`);
    assert.equal(otherPage.status, 200);
    const otherHtml = await otherPage.text();
    assert.ok(!otherHtml.includes(sleepBody) && !otherHtml.includes(draftRoutineBody), 'Unrelated and draft bodies must not appear');
    assert.ok(!otherHtml.includes(sleepCheckout) && !otherHtml.includes('test-draft-checkout'), 'Unrelated and draft checkout links must not appear');
  }
  const catalog = await check('/lab/store');
  assert.equal(catalog.status, 200);
  const catalogHtml = await catalog.text();
  assert.ok(catalogHtml.includes(youtubeVideo(sleepVideoId).thumbnail) && !catalogHtml.includes(sleepImage));
  assert.ok(!catalogHtml.includes(draftImage) && !catalogHtml.includes(draftVideoId));
  for (const slug of ['sleep', 'meal', 'gut', 'rest']) assert.ok(catalogHtml.includes(`href="/lab/store/${slug}"`));
  for (const hidden of [sleepPostTitle, sleepBody, sleepCheckout, '28 DAYS / 01']) assert.ok(!catalogHtml.includes(hidden));
  assert.match(catalogHtml, /<h1[^>]*>28일 프로그램<\/h1>/);
  assert.ok(catalogHtml.includes('class="earth-section-head"'));
  assert.ok(catalogHtml.includes('class="earth-strip"') && catalogHtml.includes('28DaysFit Program'));
  assert.ok(catalogHtml.includes('class="lab-article-list lab-store-programs"'));
  const catalogText = catalogHtml.replace(/<!--.*?-->/gs, '');
  for (const name of ['수면리듬', '식사편안', '장리듬', '쉼과회복']) assert.ok(catalogText.includes(`${name} 프로그램</h2>`));
  console.log('PASS store catalog shows four program cards; detail retains linked post and checkout');

  for (const [path, images] of [
    ['/lab', [storyVideoId, challengeVideoId, sleepVideoId].map((id) => youtubeVideo(id).thumbnail)],
    ['/lab/articles', [youtubeVideo(storyVideoId).thumbnail]],
    ['/lab/challenges', [youtubeVideo(challengeVideoId).thumbnail]],
    [`/lab/challenges/${challengeId}`, [imageUrl(challengeImage), imageUrl(challengeInline), youtubeVideo(challengeVideoId).embed.replaceAll('&', '&amp;')]],
  ]) {
    const response = await check(path);
    assert.equal(response.status, 200);
    const html = await response.text();
    for (const url of images) assert.ok(html.includes(url), `No cover or player for ${path}`);
    assert.ok(!html.includes(imageUrl(draftImage)) && !html.includes(draftVideoId));
    if (!path.endsWith(challengeId)) assert.ok(!html.includes('<iframe'), 'Cards must not load the video player');
    else assert.ok(!html.includes('YouTube에서 보기'));
  }
  const clearVideo = await submit(admin, { intent: 'publish', youtube_url: '' });
  assert.equal(clearVideo.status, 303);
  assert.equal((await check(imageUrl(articleInline))).status, 404, 'Deleting the inline marker closes the image address');
  assert.equal(writes.at(-1).update.youtube_id, null);
  assert.ok((await (await check('/lab/articles')).text()).includes(imageUrl(replacementImage)));
  assert.ok(!(await (await check(`/lab/articles/${postId}`)).text()).includes('<iframe'));
  const clear = await submit(admin, { intent: 'publish', image_path: '', image_alt: '' });
  assert.equal(clear.status, 303);
  assert.equal(writes.at(-1).update.image_path, null);
  assert.equal((await check(imageUrl(replacementImage))).status, 404);
  console.log('PASS cover and video placement, draft isolation, removal and fallback across article, challenge and store');
} finally {
  if (app && app.exitCode === null) {
    const closed = once(app, 'exit');
    app.kill();
    await closed;
  }
  await new Promise((resolve) => stub.close(resolve));
}
