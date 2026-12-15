'use client';

import { useEffect, useRef, useState } from 'react';

type Shot = { url: string; img: HTMLImageElement };

const SIZES: [string, number, number][] = [
  ['Landscape 16:9', 1280, 720],
  ['Portrait 9:16', 720, 1280],
  ['Square 1:1', 1080, 1080],
];

/**
 * Builds a short video in the browser: images, a slow zoom on each, and one line
 * of text over the top. The canvas is captured with MediaRecorder, so the result
 * is a real webm file and nothing is uploaded. This is a slideshow editor, not a
 * text-to-video model, and the page says so.
 */
export default function VideoMaker() {
  const [shots, setShots] = useState<Shot[]>([]);
  const [caption, setCaption] = useState('NaukriQ');
  const [size, setSize] = useState(0);
  const [perShot, setPerShot] = useState(2.5);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [label, w, h] = SIZES[size];

  useEffect(() => {
    return () => {
      shots.forEach((s) => URL.revokeObjectURL(s.url));
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addFiles = async (files: FileList) => {
    const next: Shot[] = [];
    for (const f of Array.from(files).slice(0, 6)) {
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.src = url;
      await new Promise((res) => {
        img.onload = res;
        img.onerror = res;
      });
      next.push({ url, img });
    }
    setShots((cur) => [...cur, ...next].slice(0, 6));
  };

  const draw = (ctx: CanvasRenderingContext2D, shot: Shot, t: number, W: number, H: number) => {
    const zoom = 1.02 + 0.06 * t; // slow push in
    const scale = Math.max(W / shot.img.width, H / shot.img.height) * zoom;
    const dw = shot.img.width * scale;
    const dh = shot.img.height * scale;
    ctx.fillStyle = '#0E0F0C';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(shot.img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    // caption band
    const grad = ctx.createLinearGradient(0, H * 0.6, 0, H);
    grad.addColorStop(0, 'rgba(14,15,12,0)');
    grad.addColorStop(1, 'rgba(14,15,12,0.75)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, H * 0.6, W, H * 0.4);
    if (caption.trim()) {
      const fs = Math.round(Math.min(W, H) * 0.075);
      ctx.fillStyle = '#F7F7F2';
      ctx.font = `600 ${fs}px system-ui, -apple-system, Segoe UI, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(caption.trim().slice(0, 60), W / 2, H - fs * 0.9);
    }
  };

  const render = async () => {
    if (!shots.length) {
      setError('Pehle ek ya do image chuniye.');
      return;
    }
    setError('');
    setUrl('');
    setBusy(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx || typeof MediaRecorder === 'undefined') {
      setError('Is browser me recording support nahi hai. Chrome ya Edge me try karein.');
      setBusy(false);
      return;
    }
    const stream = canvas.captureStream(30);
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const done = new Promise<Blob>((resolve) => {
      rec.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
    });
    rec.start(200);

    const total = shots.length * perShot * 1000;
    const start = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        const elapsed = performance.now() - start;
        if (elapsed >= total) return resolve();
        const idx = Math.min(shots.length - 1, Math.floor(elapsed / (perShot * 1000)));
        const t = (elapsed % (perShot * 1000)) / (perShot * 1000);
        draw(ctx, shots[idx], t, w, h);
        requestAnimationFrame(tick);
      };
      tick();
    });
    rec.stop();
    const blob = await done;
    stream.getTracks().forEach((t) => t.stop());
    setUrl(URL.createObjectURL(blob));
    setBusy(false);
  };

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
      <div className="rounded-[16px] border border-line bg-surf p-4 sm:p-5">
        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-dim" htmlFor="vid-imgs">
          Images (1-6)
        </label>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label htmlFor="vid-imgs" className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full bg-ink px-4 text-[12.5px] font-semibold text-onink hover:opacity-90">
            Choose images
          </label>
          <input
            id="vid-imgs"
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => e.target.files && void addFiles(e.target.files)}
          />
          <span className="text-[11.5px] text-dim">{shots.length ? `${shots.length} added` : 'koi image nahi'}</span>
          {shots.length ? (
            <button type="button" onClick={() => setShots([])} className="rounded-full border border-line px-3 py-1.5 text-[11.5px] text-mut hover:text-txt">
              Clear
            </button>
          ) : null}
        </div>

        <label className="mt-4 block text-[11px] font-semibold uppercase tracking-[0.12em] text-dim" htmlFor="vid-caption">
          Caption
        </label>
        <input
          id="vid-caption"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          maxLength={60}
          className="mt-2 w-full rounded-[12px] border border-line bg-surf2 px-3 py-2.5 text-[14px] text-txt outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />

        <div className="mt-4 flex flex-wrap gap-1.5">
          {SIZES.map(([name], i) => (
            <button
              key={name}
              type="button"
              onClick={() => setSize(i)}
              aria-pressed={size === i}
              className={`min-h-[44px] rounded-full border px-3 text-[12px] ${
                size === i ? 'border-ink bg-ink font-semibold text-onink' : 'border-line bg-surf text-mut hover:border-line2 hover:text-txt'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        <label className="mt-4 block text-[12px] text-mut">
          Har image: {perShot.toFixed(1)}s · total {(shots.length * perShot).toFixed(1)}s
          <input type="range" min={1} max={5} step={0.5} value={perShot} onChange={(e) => setPerShot(Number(e.target.value))} className="mt-2 w-full accent-[#4F6A16]" />
        </label>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void render()}
            disabled={busy || !shots.length}
            className="inline-flex min-h-[44px] items-center rounded-full bg-ink px-5 text-[12.5px] font-semibold text-onink disabled:opacity-50"
          >
            {busy ? 'Ban raha hai…' : 'Make video'}
          </button>
          {url ? (
            <a href={url} download={`naukriq-video-${Date.now()}.webm`} className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf px-4 text-[12.5px] text-mut hover:border-line2 hover:text-txt">
              Download webm
            </a>
          ) : null}
        </div>
        {error ? <p className="mt-3 text-[12.5px] text-errfg">{error}</p> : null}

        <p className="mt-4 max-w-[62ch] text-[11.5px] leading-relaxed text-dim">
          Ye ek slideshow editor hai: aapki images par slow zoom aur ek caption, seedha browser me record hota hai.
          Text-to-video AI model nahi hai - wo sab paid ya key wale routes hain. Kuch upload nahi hota.
        </p>
      </div>

      <div className="rounded-[16px] border border-line bg-surf p-4 sm:p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-dim">Preview · {label}</p>
        <canvas ref={canvasRef} className="mt-2 w-full rounded-[12px] border border-line bg-bg2" style={{ aspectRatio: `${w} / ${h}` }} />
        {url ? <video src={url} controls className="mt-3 w-full rounded-[12px] border border-line" /> : null}
      </div>
    </div>
  );
}
