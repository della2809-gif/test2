import assert from 'node:assert/strict';
import { articleSummary, inspectWriting, writingGuides } from '../lib/lab-writing.js';

assert.deepEqual(Object.keys(writingGuides), ['articles', 'challenges', 'store']);
for (const guide of Object.values(writingGuides)) {
  assert.ok(guide.titleExample && guide.prompt && guide.sections.length > 1 && guide.checks.length > 1);
}
const body = '질문에 바로 답하는 첫 문단을 여기에 기록합니다.\n\n## 참고 자료\nhttps://example.test/source';
const article = inspectWriting('수면 루틴을 기록하는 방법', body, 'articles');
assert.ok(article.hasSpecificTitle && article.hasLead && article.hasSource);
assert.deepEqual(article.headings, ['참고 자료']);
assert.equal(article.description, articleSummary(body));
assert.equal(articleSummary('a'.repeat(141)), 'a'.repeat(140) + '…');
assert.deepEqual(inspectWriting('예시', body, 'store').headings, []);
const placeholder = inspectWriting('', '[작성할 내용]\n\n## 참고 자료\n[작성할 내용]', 'articles');
assert.equal(placeholder.hasLead, false);
assert.equal(placeholder.hasSource, false);
console.log('PASS category templates and shared search description');
