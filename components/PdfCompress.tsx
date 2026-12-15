'use client';

import { useState } from 'react';

/**
 * Shrinks a PDF by drawing each page onto a canvas at a chosen resolution and
 * assembling the result again with jsPDF. The trade is stated on the page: the
 * output is an image-based PDF, so text is no longer selectable and links are
 * gone. Nothing is uploaded; the whole job runs in this tab.
 */
export default function PdfCompress() {
  const [busy, setBusy] = useState(false);
  const [scale, setScale] = useState(1.4);
  const [quality, setQuality] = useState(0.7);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ url: string; size: number; name: string; before: number } | null>(null);

  const run = async (file: File) => {
    setBusy(true);
    setError('');
    setInfo('PDF padha ja raha hai…');
    setResult(null);
    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const { jsPDF } = await import('jspdf');

      let out: InstanceType<typeof jsPDF> | null = null;
      for (let i = 1; i <= doc.numPages; i += 1) {
        setInfo(`Page ${i} of ${doc.numPages}…`);
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('canvas');
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        const img = canvas.toDataURL('image/jpeg', quality);
        const w = viewport.width;
        const h = viewport.height;
        if (!out) {
          out = new jsPDF({ unit: 'pt', format: [w, h], orientation: w > h ? 'landscape' : 'portrait' });
        } else {
          out.addPage([w, h], w > h ? 'landscape' : 'portrait');
        }
        out.addImage(img, 'JPEG', 0, 0, w, h);
      }
      if (!out) throw new Error('empty');
      const blob = out.output('blob');
      setResult({
        url: URL.createObjectURL(blob),
        size: blob.size,
        name: file.name.replace(/\.pdf$/i, '') + '-compressed.pdf',
        before: file.size,
      });
      setInfo('');
    } catch (e) {
      setError(
        String(e).includes('password') || String(e).includes('Password')
          ? 'Ye PDF password-protected hai, isliye compress nahi ho payi.'
          : 'PDF compress nahi ho payi. Koi doosri file try karein.',
      );
      setInfo('');
    } finally {
      setBusy(false);
    }
  };

  const pct = result && result.size ? '' : '';

  return (
    <div className="mt-4">
      <div className="rounded-[16px] border border-line bg-surf p-4 sm:p-5">
        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-dim" htmlFor="pdf">
          PDF chuniye
        </label>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label
            htmlFor="pdf"
            className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-full px-4 text-[12.5px] font-semibold transition-colors focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2 focus-within:ring-offset-bg ${
              busy ? 'bg-chip text-dim' : 'bg-ink text-onink hover:opacity-90'
            }`}
          >
            {busy ? 'Kaam chal raha hai…' : 'Choose a PDF'}
          </label>
          <input
            id="pdf"
            type="file"
            accept="application/pdf"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void run(f);
            }}
            className="sr-only"
          />
          <span className="text-[11.5px] text-dim">Ya file ko yahan drag karein</span>
        </div>
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f && !busy) void run(f);
          }}
          className="mt-2 rounded-[12px] border border-dashed border-line px-3 py-4 text-center text-[11.5px] text-dim"
        >
          Drop zone (PDF)
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-[12px] text-mut">
            Resolution: {scale.toFixed(1)}×
            <input type="range" min={0.8} max={2.4} step={0.2} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="mt-2 w-full accent-[#4F6A16]" />
            <span className="text-[11px] text-dim">Kam = chhoti file, kam sharp.</span>
          </label>
          <label className="block text-[12px] text-mut">
            Image quality: {Math.round(quality * 100)}%
            <input type="range" min={0.4} max={0.95} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="mt-2 w-full accent-[#4F6A16]" />
            <span className="text-[11px] text-dim">Kam = chhoti file, zyada blur.</span>
          </label>
        </div>

        {busy ? <p className="mt-3 text-[12.5px] text-mut" aria-live="polite">{info || 'Kaam chal raha hai…'}</p> : null}
        {error ? <p className="mt-3 text-[12.5px] text-errfg">{error}</p> : null}
        {result ? (
          <div className="mt-3 rounded-[12px] bg-chip px-3 py-2.5 text-[12.5px] text-mut">
            <p className="tabular-nums">
              Before {(result.before / 1024).toFixed(0)} KB → after {(result.size / 1024).toFixed(0)} KB{' '}
              {result.size < result.before ? (
                <span className="text-okfg">({Math.round((1 - result.size / result.before) * 100)}% chhoti)</span>
              ) : (
                <span className="text-errfg">(badh gayi)</span>
              )}
            </p>
            <a href={result.url} download={result.name} className="mt-1 inline-flex font-semibold text-txt underline decoration-line2 underline-offset-2 hover:text-accent">
              Download PDF
            </a>
            {result.size >= result.before ? (
              <p className="mt-1 text-[11.5px] text-dim">
                Text-only PDF me har page image ban jaata hai, isliye file badh sakti hai. Aise file ke liye slider
                neeche le jaayein ya original hi rakhein.
              </p>
            ) : null}
          </div>
        ) : null}

        <p className="mt-4 max-w-[70ch] text-[11.5px] leading-relaxed text-dim">
          Ye tool har page ko image bana kar naya PDF banata hai, isliye size kam hota hai par text select nahi rahega
          aur links hat jayenge. Scanned documents aur image-heavy PDFs pe sabse achha kaam karta hai. Kuch upload nahi
          hota - sab aapke browser me hota hai.
        </p>
      </div>
    </div>
  );
}
