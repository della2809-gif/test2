'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { prepareSectionUpload, saveSectionMedia } from '../actions';

export default function MediaForm({ section }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const router = useRouter();

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const file = fields.get('file');
    if (!file?.size) return setMessage('파일을 선택해 주세요.');
    setBusy(true);
    setMessage('파일을 올리는 중입니다…');
    try {
      const upload = await prepareSectionUpload(section, file.type, file.size);
      if (upload.error) return setMessage(upload.error);
      const client = createClient(upload.url, upload.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
      const { error } = await client.storage.from('lab-section-media').uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type });
      if (error) return setMessage('파일을 올리지 못했습니다. 다시 시도해 주세요.');
      const saved = await saveSectionMedia(section, upload.path, String(fields.get('alt') ?? ''));
      if (saved.error) return setMessage(saved.error);
      form.reset();
      setMessage('대표 미디어를 저장했습니다.');
      router.refresh();
    } catch {
      setMessage('작업을 완료하지 못했습니다. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit}>
    <p>JPG, PNG, WebP, MP4, WebM 중 한 파일을 최대 20MB까지 올릴 수 있습니다. 저장하면 대표 이미지나 영상으로 공개됩니다.</p>
    <label>이미지 또는 동영상<input name="file" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" required /></label>
    <label>이미지 설명 또는 영상 제목<input name="alt" maxLength={160} /></label>
    <button disabled={busy}>{busy ? '업로드 중…' : '업로드 및 적용'}</button>
    <p role="status">{message}</p>
  </form>;
}
