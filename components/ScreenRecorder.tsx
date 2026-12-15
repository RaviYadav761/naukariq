'use client';

import { useEffect, useRef, useState } from 'react';

export default function ScreenRecorder() {
  const [recording, setRecording] = useState(false);
  const [url, setUrl] = useState('');
  const [size, setSize] = useState(0);
  const [error, setError] = useState('');
  const [mic, setMic] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      if (timer.current) window.clearInterval(timer.current);
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  const start = async () => {
    setError('');
    setUrl('');
    setSize(0);
    try {
      if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') {
        setError('Is browser me screen recording support nahi hai. Chrome, Edge ya Firefox (desktop) me try karein.');
        return;
      }
      const display = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false });
      let tracks: MediaStreamTrack[] = display.getVideoTracks();
      if (mic) {
        try {
          const audio = await navigator.mediaDevices.getUserMedia({ audio: true });
          tracks = [...tracks, ...audio.getAudioTracks()];
        } catch {
          /* mic denied: record video only */
        }
      }
      const mixed = new MediaStream(tracks);
      stream.current = mixed;
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
          ? 'video/webm;codecs=vp8,opus'
          : 'video/webm';
      const r = new MediaRecorder(mixed, { mimeType: mime });
      rec.current = r;
      chunks.current = [];
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.current.push(e.data);
      };
      r.onstop = () => {
        const blob = new Blob(chunks.current, { type: 'video/webm' });
        setUrl(URL.createObjectURL(blob));
        setSize(blob.size);
        setRecording(false);
        if (timer.current) window.clearInterval(timer.current);
        stream.current?.getTracks().forEach((t) => t.stop());
      };
      display.getVideoTracks()[0].addEventListener('ended', () => {
        if (rec.current && rec.current.state !== 'inactive') rec.current.stop();
      });
      r.start(1000);
      setRecording(true);
      setSeconds(0);
      timer.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch (e) {
      setRecording(false);
      const msg = String(e);
      setError(
        msg.includes('Permission') || msg.includes('NotAllowed')
          ? 'Aapne share karna cancel kar diya, ya permission nahi mili.'
          : 'Recording shuru nahi ho payi. Dobara try karein.',
      );
    }
  };

  const stop = () => {
    if (rec.current && rec.current.state !== 'inactive') rec.current.stop();
  };

  const mmss = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <div className="mt-4">
      <div className="rounded-[16px] border border-line bg-surf p-4 sm:p-5">
        <label className="flex items-center gap-2 text-[12.5px] text-mut">
          <input type="checkbox" checked={mic} onChange={(e) => setMic(e.target.checked)} className="h-4 w-4" />
          Microphone bhi record karein (aapki permission lagegi)
        </label>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {recording ? (
            <button type="button" onClick={stop} className="inline-flex min-h-[44px] items-center rounded-full bg-ink px-5 text-[12.5px] font-semibold text-onink">
              Stop recording
            </button>
          ) : (
            <button type="button" onClick={start} className="inline-flex min-h-[44px] items-center rounded-full bg-ink px-5 text-[12.5px] font-semibold text-onink">
              Start recording
            </button>
          )}
          <span className="text-[12.5px] tabular-nums text-dim" aria-live="polite">
            {recording ? `Recording · ${mmss}` : url ? 'Recording ready' : 'Not recording'}
          </span>
          {url ? (
            <a href={url} download={`naukriq-recording-${Date.now()}.webm`} className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf px-4 text-[12.5px] text-mut hover:border-line2 hover:text-txt">
              Download {size ? `(${(size / 1048576).toFixed(1)} MB)` : ''}
            </a>
          ) : null}
        </div>

        {error ? <p className="mt-3 text-[12.5px] text-errfg">{error}</p> : null}

        {url ? <video src={url} controls className="mt-4 w-full rounded-[12px] border border-line" /> : null}

        <p className="mt-4 max-w-[70ch] text-[11.5px] leading-relaxed text-dim">
          Recording aapke browser me hoti hai: screen aur mic ka data kahin upload nahi hota. File webm format me
          milti hai, jo Chrome, Edge, Firefox aur VLC me chalti hai. Safari me support nahi hai.
        </p>
      </div>
    </div>
  );
}
