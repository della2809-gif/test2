'use client';

import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { preparePostImage } from '../actions';
import { postImage, postImageBucket, postImageFiles, postImageMaxBytes } from '../../../lib/lab-post-images';

const slots = {
  articles: [['홈 대표', '16 / 10'], ['홈 보조', '4 / 3'], ['목록', '16 / 9'], ['상세 상단', '2 / 1']],
  challenges: [['홈 대표 예시 (실제 비율은 화면에 따라 달라짐)', '1 / 1'], ['목록', '16 / 9'], ['상세 상단', '2 / 1']],
  store: [['홈·목록·상세', '16 / 9']],
};

export default function PostImageField({ section, path, alt, onPath, onAlt, busy, onBusy, pending }) {
  const [message, setMessage] = useState('');
  const image = postImage({ image_path: path, image_alt: alt }, true);

  async function upload(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file || busy || pending) return;
    if (!postImageFiles.has(file.type) || file.size < 1 || file.size > postImageMaxBytes) {
      setMessage('JPG, PNG, WebP 파일을 최대 4MB까지 선택해 주세요.');
      return;
    }
    onBusy(true);
    setMessage('이미지를 올리는 중입니다…');
    try {
      const target = await preparePostImage(file.type, file.size);
      if (target.error) return setMessage(target.error);
      const client = createClient(target.url, target.key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const { error } = await client.storage.from(postImageBucket)
        .uploadToSignedUrl(target.path, target.token, file, { contentType: file.type });
      if (error) return setMessage('업로드하지 못했습니다. 파일을 다시 선택해 주세요.');
      onPath(target.path);
      onAlt('');
      setMessage('업로드했습니다. 초안 저장 또는 공개 게시를 눌러 글에 연결하세요.');
    } catch {
      setMessage('이미지를 올리지 못했습니다. 다시 시도해 주세요.');
    } finally {
      onBusy(false);
    }
  }

  return <fieldset className="admin-post-image" disabled={busy || pending}>
    <legend>글 대표 이미지 (선택)</legend>
    <input type="hidden" name="image_path" value={path} />
    <p className="admin-editor-hint" id="post-image-guide">권장 업로드: 1600×900px (16:9) · JPG, PNG, WebP · 최대 4MB.
      화면마다 표시 비율이 달라 가장자리가 잘릴 수 있습니다. 중요한 글자·인물은 중앙에 배치해 주세요.</p>
    <label>이미지 파일 선택<input type="file" accept={[...postImageFiles.keys()].join(',')}
      aria-describedby="post-image-guide" onChange={upload} /></label>
    <label>대체 텍스트 (선택)<input name="image_alt" maxLength={160} value={alt}
      disabled={!image} onChange={(event) => onAlt(event.target.value)} placeholder="사진에 보이는 내용을 짧게 설명해 주세요." /></label>
    <ul className="admin-image-previews">
      {slots[section].map(([label, ratio]) => <li key={label}>
        {image && <div className="admin-image-preview" style={{ aspectRatio: ratio }}>
          <img src={image.src} alt="" />
        </div>}
        <small>{label} · {ratio.replace(' / ', ':')}</small>
      </li>)}
    </ul>
    {image && <button className="lab-secondary" type="button" onClick={() => {
      onPath('');
      onAlt('');
      setMessage('이미지를 빼려면 글을 저장하세요. 기존 기본 이미지로 돌아갑니다.');
    }}>이 글에서 이미지 빼기</button>}
    <p role="status">{message}</p>
  </fieldset>;
}
