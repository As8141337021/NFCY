'use client';

import { useId, useState } from 'react';
import { api } from '@/lib/client';
import { INTRO_CHUNK_BYTES, INTRO_FORMAT_HINT, MAX_INTRO_BYTES, MAX_INTRO_MB, MAX_INTRO_SECONDS } from '@/lib/intro-video';

function readDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const media = document.createElement('video');
    // Modern H.264 MOV files use the same video demuxer as MP4.
    const source = /\.mov$/i.test(file.name) || file.type === 'video/quicktime'
      ? file.slice(0, file.size, 'video/mp4')
      : file;
    const url = URL.createObjectURL(source);
    const timer = window.setTimeout(() => finish(NaN), 8000);
    function finish(duration: number) {
      window.clearTimeout(timer);
      media.onloadedmetadata = null;
      media.onerror = null;
      media.removeAttribute('src');
      media.load();
      URL.revokeObjectURL(url);
      resolve(duration);
    }
    media.preload = 'metadata';
    media.onloadedmetadata = () => finish(media.duration);
    media.onerror = () => finish(NaN);
    media.src = url;
  });
}

export default function IntroVideoPicker({ profileId, url, onChanged }: {
  profileId: string;
  url: string | null;
  onChanged: (url: string | null) => void;
}) {
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const endpoint = `/api/profile/${profileId}/intro-video`;

  async function upload(file: File) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (!file.size || file.size > MAX_INTRO_BYTES) throw new Error(`Choose a video up to ${MAX_INTRO_MB} MB.`);
      const duration = await readDuration(file);
      if (!Number.isFinite(duration) || duration <= 0) throw new Error(`Choose a playable video: ${INTRO_FORMAT_HINT}.`);
      if (duration > MAX_INTRO_SECONDS) throw new Error('Trim your video to 30 seconds or less.');
      const ids: string[] = [];
      for (let offset = 0; offset < file.size; offset += INTRO_CHUNK_BYTES) {
        const form = new FormData();
        form.append('file', file.slice(offset, offset + INTRO_CHUNK_BYTES));
        setMessage(`Uploading part ${ids.length + 1} of ${Math.ceil(file.size / INTRO_CHUNK_BYTES)}…`);
        const part = await api<{ id: string }>(endpoint, { method: 'POST', body: form });
        if (!part.ok) throw new Error(part.error.message);
        ids.push(part.data.id);
      }
      setMessage('Checking your video…');
      const result = await api<{ introVideoUrl: string }>(endpoint, { json: { ids } });
      if (!result.ok) throw new Error(result.error.message);
      onChanged(result.data.introVideoUrl);
      setMessage('Intro video saved.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The video could not be uploaded.');
      setMessage('');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError('');
    setMessage('');
    const result = await api<{ introVideoUrl: null }>(endpoint, { method: 'DELETE' });
    if (result.ok) {
      onChanged(result.data.introVideoUrl);
      setMessage('Intro video removed.');
    } else {
      setError(result.error.message);
    }
    setBusy(false);
  }

  return (
    <div className="field">
      <label htmlFor={inputId}>Business intro video (optional)</label>
      <p className="muted small" id={`${inputId}-hint`}>Introduce yourself and your business in up to 30 seconds. {INTRO_FORMAT_HINT}, up to {MAX_INTRO_MB} MB. Uploads save automatically.</p>
      {url ? <video className="pp-intro-video" src={url} controls playsInline preload="none" aria-label="Current business intro video" /> : null}
      <input id={inputId} type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" disabled={busy} aria-describedby={`${inputId}-hint`}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void upload(file);
        }} />
      {url ? <button type="button" className="btn btn-quiet btn-sm" onClick={() => void remove()} disabled={busy}>Remove intro video</button> : null}
      {message ? <p className="muted small" role="status">{message}</p> : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </div>
  );
}
