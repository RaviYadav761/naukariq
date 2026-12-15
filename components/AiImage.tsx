'use client';

import { useRef, useState } from 'react';

const RATIOS: [string, number, number][] = [
  ['Square 1:1', 1, 1],
  ['Landscape 16:9', 16, 9],
  ['Portrait 9:16', 9, 16],
  ['Post 4:5', 4, 5],
];

const FREE_SIZE = 512; // the size the free, keyless route actually serves

export default function AiImage() {
  const [prompt, setPrompt] = useState('');
  const [ratio, setRatio] = useState(0);
  const [src, setSrc] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const imgRef = useRef<HTMLImageElement | null>(null);

  const generate = () => {
    if (!prompt.trim()) {
      setError('Pehle prompt likhein.');
      return;
    }
    setError('');
    setNote('');
    setBusy(true);
    setSrc('');
    const seed = Math.floor(Math.random() * 1_000_000);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt.trim())}?width=${FREE_SIZE}&height=${FREE_SIZE}&model=turbo&nologo=true&seed=${seed}`;
    setSrc(url);
  };

  const download = async () => {
    const img = imgRef.current;
    if (!img || !img.complete) return;
    const [, rw, rh] = RATIOS[ratio];
    const targetRatio = rw / rh;
    // Crop the 512 square to the chosen shape, keeping the centre.
    let sw = img.naturalWidth;
    let sh = Math.round(sw / targetRatio);
    if (sh > img.naturalHeight) {
      sh = img.naturalHeight;
      sw = Math.round(sh * targetRatio);
    }
    const sx = Math.round((img.naturalWidth - sw) / 2);
    const sy = Math.round((img.naturalHeight - sh) / 2);
    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    try {
      ctx.drawImage(img, sx, sy, sw, sh);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `naukriq-${RATIOS[ratio][0].split(' ')[1].replace(':', 'x')}-${Date.now()}.jpg`;
        a.click();
        URL.revokeObjectURL(a.href);
      }, 'image/jpeg', 0.92);
      setNote(`Crop kiya: ${sw} × ${sh} px (centre se, ${RATIOS[ratio][0]}).`);
    } catch {
      setError('Crop nahi ho paya. Image par right-click karke save karein.');
    }
  };

  return (
    <div className="mt-4">
      <div className="rounded-[16px] border border-line bg-surf p-4 sm:p-5">
        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-dim" htmlFor="prompt">
          Prompt
        </label>
        <textarea
          id="prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          placeholder="a red fort at sunrise, watercolour"
          className="mt-2 w-full rounded-[12px] border border-line bg-surf2 px-3 py-2.5 text-[14px] text-txt outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />

        <div className="mt-3 flex flex-wrap gap-1.5">
          {RATIOS.map(([name], i) => (
            <button
              key={name}
              type="button"
              onClick={() => setRatio(i)}
              aria-pressed={ratio === i}
              className={`min-h-[44px] rounded-full border px-3 text-[12px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
                ratio === i ? 'border-ink bg-ink font-semibold text-onink' : 'border-line bg-surf text-mut hover:border-line2 hover:text-txt'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={generate}
            disabled={busy}
            className="inline-flex min-h-[44px] items-center rounded-full bg-ink px-5 text-[12.5px] font-semibold text-onink transition-transform hover:-translate-y-px disabled:opacity-60"
          >
            {busy ? 'Ban raha hai…' : 'Generate image'}
          </button>
          {src ? (
            <button type="button" onClick={download} className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf px-4 text-[12.5px] text-mut hover:border-line2 hover:text-txt">
              Download {RATIOS[ratio][0]}
            </button>
          ) : null}
          {error ? <span className="text-[12px] text-errfg">{error}</span> : null}
        </div>

        <div className="mt-4 grid place-items-center overflow-hidden rounded-[14px] border border-line bg-surf2" style={{ aspectRatio: '1 / 1', maxHeight: 460 }}>
          {src ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              ref={imgRef}
              src={src}
              alt={prompt || 'generated image'}
              className="h-full w-full object-contain"
              onLoad={() => setBusy(false)}
              onError={() => {
                setBusy(false);
                setError('Image nahi aayi. Free route kabhi busy hota hai - 10-20 second baad dobara try karein, ya prompt chhota karein.');
              }}
            />
          ) : (
            <p className="px-6 text-center text-[12.5px] text-dim">Image yahan aayegi (512 × 512, free tier).</p>
          )}
        </div>

        {note ? <p className="mt-2 text-[11.5px] text-okfg">{note}</p> : null}

        <p className="mt-3 max-w-[70ch] text-[11.5px] leading-relaxed text-dim">
          Free keyless route 512 × 512 tak hi image deta hai (Pollinations ka turbo model) - bade sizes ke liye unki key
          chahiye. Isliye yahan 512 par image banti hai aur download ke waqt aapke chune hue shape me centre se crop hoti
          hai. Prompt unke server par jaata hai, isliye private detail na likhein; koi signup ya payment nahi lagta.
        </p>
      </div>
    </div>
  );
}
