'use client';

import { useActionState, useRef, useState } from 'react';
import { labCanonicalOrigin, labMetadata } from '../../../lib/lab-seo';
import { inspectWriting, writingGuides } from '../../../lib/lab-writing';
import { routines } from '../../../lib/routines';
import { youtubeIdFromUrl, youtubeVideo } from '../../../lib/lab-youtube.mjs';
import { bodyWithoutImages, inlineImageMarker, inlineImages, insertInlineImage, maxInlineImages, maxPostBody } from '../../../lib/lab-inline-images.mjs';
import { postImage, postImageFiles } from '../../../lib/lab-post-images';
import { savePost } from '../actions';
import PostImageField from './post-image-field';
import { uploadPostImage } from './upload-post-image';

export default function PostEditor({ section, post }) {
  const [title, setTitle] = useState(post?.title ?? '');
  const [body, setBody] = useState(post?.body ?? '');
  const [checkout, setCheckout] = useState(post?.checkout_url ?? '');
  const [routineSlug, setRoutineSlug] = useState(post?.routine_slug ?? '');
  const [imagePath, setImagePath] = useState(post?.image_path ?? '');
  const [imageAlt, setImageAlt] = useState(post?.image_alt ?? '');
  const [videoUrl, setVideoUrl] = useState(youtubeVideo(post?.youtube_id)?.watch ?? '');
  const [uploading, setUploading] = useState(false);
  const [bodyImageStatus, setBodyImageStatus] = useState('');
  const [state, action, pending] = useActionState(savePost, null);
  const bodyInput = useRef(null);
  const bodyFile = useRef(null);
  const bodyPosition = useRef(null);
  const store = section === 'store';
  const guide = writingGuides[section];
  const video = youtubeVideo(youtubeIdFromUrl(videoUrl));
  const result = inspectWriting(title.trim(), body.trim(), section);
  const pictures = inlineImages(body);
  const storePath = routineSlug ? `/lab/store/${routineSlug}` : '/lab/store';
  const publishedPath = post?.published ? (store ? (post.routine_slug ? `/lab/store/${post.routine_slug}` : null) : `/lab/${section}/${post.id}`) : null;
  const metadata = (!store || routineSlug) && labMetadata({
    path: store ? storePath : post ? `/lab/${section}/${post.id}` : `/lab/${section}`,
    title: title.trim() || '글 제목', description: result.description,
  });

  function insertTemplate() {
    if (body.trim()) return;
    const sections = guide.sections.map((heading) => `${store ? '' : '## '}${heading}\n[작성할 내용]`);
    setBody(['[작성할 내용]', ...sections].join('\n\n'));
    bodyInput.current?.focus();
  }

  async function insertBodyFile(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file || uploading || pending) return;
    if (pictures.length >= maxInlineImages || body.length > maxPostBody - 235) {
      setBodyImageStatus('본문은 24,000자, 사진은 최대 10장까지 넣을 수 있습니다.');
      return;
    }
    setUploading(true);
    setBodyImageStatus('본문에 넣을 사진을 올리는 중입니다…');
    try {
      const result = await uploadPostImage(file);
      if (result.error) return setBodyImageStatus(result.error);
      const next = insertInlineImage(body, bodyPosition.current ?? body.length, result.path, '');
      setBody(next.body);
      setBodyImageStatus('사진을 넣었습니다. 아래에서 사진 설명을 추가하고 글을 저장하세요.');
      requestAnimationFrame(() => {
        bodyInput.current?.focus();
        bodyInput.current?.setSelectionRange(next.caret, next.caret);
      });
    } finally {
      setUploading(false);
    }
  }

  function changeBodyImage(picture, replacement) {
    const next = body.slice(0, picture.start) + replacement + body.slice(picture.end);
    if (next.length <= maxPostBody) setBody(next);
    else setBodyImageStatus('본문이 너무 깁니다. 글을 조금 줄여 주세요.');
  }

  return <form action={action} className="admin-post-editor" onSubmit={(event) => {
    if (uploading) event.preventDefault();
  }}>
    {post && <input type="hidden" name="id" value={post.id} />}
    <input type="hidden" name="section" value={section} />
    <div className="admin-editor-grid">
      <div>
        <p className="admin-editor-intent">{guide.prompt}</p>
        {store && <label>공개할 루틴프로그램<select name="routine_slug" value={routineSlug} onChange={(e) => setRoutineSlug(e.target.value)}>
          <option value="">선택 안 함 · 스토어에서 표시하지 않음</option>
          {routines.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
        </select></label>}
        <label>제목<input name="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={guide.titleExample} maxLength={120} required /></label>
        <PostImageField section={section} path={imagePath} alt={imageAlt} onPath={setImagePath} onAlt={setImageAlt}
          busy={uploading} onBusy={setUploading} pending={pending} />
        <fieldset className="admin-post-image">
          <legend>유튜브 영상 (선택)</legend>
          <label>유튜브 링크<input name="youtube_url" inputMode="url" autoComplete="off" maxLength={2048} value={videoUrl}
            onChange={(event) => setVideoUrl(event.target.value)} aria-describedby="post-video-guide"
            placeholder="https://youtu.be/동영상ID" /></label>
          <p className="admin-editor-hint" id="post-video-guide">영상 링크를 붙여넣으면 카드에는 유튜브 썸네일, 본문에는 재생 화면이 표시됩니다. 링크를 비우고 저장하면 영상이 제거됩니다.</p>
          {video && <div className="admin-image-preview" style={{ aspectRatio: '16 / 9', maxWidth: 240 }}>
            <img src={video.thumbnail} alt="유튜브 카드 썸네일 미리보기" loading="lazy" />
          </div>}
          {videoUrl.trim() && !video && <p className="admin-editor-hint">개별 영상의 공유 링크를 확인해 주세요.</p>}
        </fieldset>
        <div className="admin-editor-body-head">
          <label htmlFor="lab-post-body">본문</label>
          <div>
            <button type="button" className="lab-secondary" disabled={uploading || pending || pictures.length >= maxInlineImages}
              aria-describedby="lab-body-image-guide" onClick={() => {
                bodyPosition.current = bodyInput.current?.selectionEnd;
                bodyFile.current?.click();
              }}>본문에 이미지 넣기</button>
            <button className="lab-secondary" type="button" onClick={insertTemplate} disabled={Boolean(body.trim()) || uploading || pending}>작성 틀 넣기</button>
          </div>
        </div>
        <input type="file" ref={bodyFile} hidden accept={[...postImageFiles.keys()].join(',')} onChange={insertBodyFile} />
        <textarea id="lab-post-body" ref={bodyInput} name="body" value={body} onChange={(e) => setBody(e.target.value)}
          rows={13} maxLength={maxPostBody} readOnly={uploading || pending} aria-describedby="lab-post-body-help lab-body-image-guide" required />
        <p className="admin-editor-hint" id="lab-body-image-guide">커서가 있는 줄 아래에 사진을 넣습니다. JPG·PNG·WebP, 한 장 4MB, 글당 10장까지. 본문에서는 사진 비율을 유지하며 자르지 않습니다.</p>
        {bodyImageStatus && <p role="status">{bodyImageStatus}</p>}
        {pictures.length > 0 && <ol className="admin-body-images" aria-label="본문에 들어간 이미지 미리보기">
          {pictures.map((picture, index) => <li key={`${picture.path}-${index}`}>
            <img src={postImage({ image_path: picture.path }, true).src} alt="" loading="lazy" />
            <label>사진 {index + 1} 설명 (선택)<input value={picture.alt} maxLength={160} disabled={uploading || pending}
              onChange={(event) => changeBodyImage(picture, inlineImageMarker(picture.path, event.target.value))} /></label>
            <button type="button" className="lab-secondary" disabled={uploading || pending}
              onClick={() => changeBodyImage(picture, '')}>사진 {index + 1} 빼기</button>
          </li>)}
        </ol>}
        <p className="admin-editor-hint" id="lab-post-body-help">{store ? '첫 문단에 상품 구성과 이용 방법을 적고, 구매는 유사나에서 진행된다고 안내하세요.' :
          <>첫 문단에서 독자의 질문에 바로 답하세요. 새 줄에 <code>## 소제목</code>을 입력하면 공개 상세의 목차에 표시됩니다.</>}</p>
        {store && <label>유사나 구매 링크<input name="checkout_url" type="url" value={checkout} onChange={(e) => setCheckout(e.target.value)} maxLength={2048} required /></label>}
      </div>

      <aside className="admin-writing-guide" aria-label="SEO·AEO·GEO 작성 도우미">
        <h3>SEO·AEO·GEO 작성 도우미</h3>
        <section className="admin-search-preview" aria-label={metadata ? '검색·공유 텍스트 미리보기' : '상품 내용 미리보기'}>
          <h4>{metadata ? '검색·공유 텍스트 미리보기' : '스토어 상품 내용 미리보기'}</h4>
          <small>{store ? (routineSlug ? `${labCanonicalOrigin}${storePath}` : '루틴 연결 전에는 공개 페이지에 표시되지 않습니다.') : publishedPath ? `${labCanonicalOrigin}${publishedPath}` : '게시하면 글 주소가 생성됩니다.'}</small>
          <strong>{metadata ? metadata.title : title.trim() || '상품 제목'}</strong>
          <p className={!metadata ? 'lab-copy' : undefined}>{metadata ? metadata.description || '본문을 입력하면 검색 설명이 표시됩니다.' : bodyWithoutImages(body).trim() || '상품 소개를 입력해 주세요.'}</p>
          <p className="admin-editor-hint">{store && routineSlug ? '게시하면 이 루틴 상세에 제목·본문과 구매 링크가 표시됩니다.' : store ? '스토어에는 네 프로그램 카드만 표시됩니다. 방문자에게 글을 보여주려면 루틴을 연결해 주세요.' :
            '현재 사이트가 제공하는 제목과 설명입니다. 검색 서비스는 실제 표시 문구를 바꿀 수 있습니다.'}</p>
        </section>
        <h4>입력한 글에서 확인한 항목</h4>
        <dl className="admin-writing-checks">
          <div><dt>SEO · 주제가 드러나는 제목</dt><dd>{result.hasSpecificTitle ? '입력됨 · 주제가 구체적인지 확인' : '제목 보완 권장'}</dd></div>
          <div><dt>AEO · 첫 문단의 핵심 답변</dt><dd>{result.hasLead ? '첫 문단 확인 · 바로 답하는지 점검' : '첫 문단에 핵심 답변 추가 권장'}</dd></div>
          {!store && <div><dt>AEO · 읽기 쉬운 소제목</dt><dd>{result.headings.length ? `${result.headings.length}개 감지` : '소제목 추가 권장'}</dd></div>}
          <div><dt>GEO · 근거와 출처</dt><dd>{result.hasSource ? '출처 표기 감지 · 실제 근거인지 확인' : '사실이나 수치에는 확인한 출처 표시 권장'}</dd></div>
        </dl>
        <h4>이 카테고리에서 확인할 내용</h4>
        <ul>{guide.checks.map((item) => <li key={item}>{item}</li>)}</ul>
        {body.includes('[작성할 내용]') && <p className="admin-editor-hint">작성 틀의 빈칸을 모두 채우면 게시할 수 있습니다. 작성 중인 글은 초안으로 저장하세요.</p>}
        <p className="admin-editor-hint">작성 참고용입니다. 근거의 정확성, 검색 순위, AI 인용을 판정하거나 보장하지 않습니다.</p>
      </aside>
    </div>
    {state?.error && <p className="admin-editor-error" role="alert">{state.error}</p>}
    <div className="admin-editor-actions">
      {post?.published ? <>
        <button name="intent" value="publish" disabled={pending || uploading}>게시 내용 저장</button>
        <button className="lab-secondary" name="intent" value="draft" disabled={pending || uploading}>공개 내리고 초안 저장</button>
      </> : <>
        <button className="lab-secondary" name="intent" value="draft" disabled={pending || uploading}>초안 저장</button>
        <button name="intent" value="publish" disabled={pending || uploading}>공개 게시</button>
      </>}
      {publishedPath && <a href={publishedPath} target="_blank" rel="noopener noreferrer">{store ? (post.routine_slug ? '공개 루틴 상세 보기 ↗' : '공개 스토어 보기 ↗') : '현재 공개 글 보기 ↗'}</a>}
      {pending && <span role="status">저장 중…</span>}
    </div>
  </form>;
}
