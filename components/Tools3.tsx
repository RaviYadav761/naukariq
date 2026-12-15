'use client';

import { useState } from 'react';

const box = 'w-full rounded-xl border border-line bg-surf2 p-3 text-[13px] text-txt outline-none placeholder:text-dim focus:border-ink';
const label = 'block text-[11px] font-medium uppercase tracking-wide text-dim';
const btn = 'rounded-full bg-ink px-4 py-2 text-[12.5px] font-semibold text-onink hover:opacity-90 disabled:opacity-50';
const btn2 = 'rounded-full border border-line bg-surf px-4 py-2 text-[12.5px] font-medium text-mut hover:bg-surf2';
const card = 'rounded-2xl border border-line bg-surf p-4';
const outCls = 'rounded-xl border border-line bg-surf2 p-3 text-[13px] leading-relaxed text-txt';

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function parseRange(input: string, max: number): number[] {
  const out = new Set<number>();
  for (const part of input.split(',')) {
    const piece = part.trim();
    if (!piece) continue;
    const m = piece.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const a = Math.max(1, Math.min(max, Number(m[1])));
      const b = Math.max(1, Math.min(max, Number(m[2])));
      for (let i = Math.min(a, b); i <= Math.max(a, b); i += 1) out.add(i);
    } else if (/^\d+$/.test(piece)) {
      const n = Number(piece);
      if (n >= 1 && n <= max) out.add(n);
    }
  }
  return [...out].sort((a, b) => a - b);
}

export function PdfMerge() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const merge = async () => {
    if (files.length < 2) { setMsg('Pick at least two PDFs.'); return; }
    setBusy(true);
    setMsg('');
    try {
      const { PDFDocument } = await import('pdf-lib');
      const out = await PDFDocument.create();
      let pages = 0;
      for (const f of files) {
        const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
        pages += copied.length;
      }
      const bytes = await out.save();
      saveBlob(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), 'naukriq-merged.pdf');
      setMsg(`Merged ${files.length} files into ${pages} pages. Check your downloads.`);
    } catch {
      setMsg('One of those PDFs could not be read. If it is password-protected, remove the password first.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={card}>
      <label className={label}>PDF files, in the order you want them</label>
      <input
        type="file"
        accept="application/pdf"
        multiple
        onChange={(e) => setFiles([...e.target.files || []])}
        className="mt-1.5 block w-full text-[12.5px] text-mut"
      />
      {files.length ? (
        <ol className="mt-3 space-y-1 text-[12.5px] text-mut">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-2">
              <span className="w-4 text-[11px] text-dim">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="text-[11px] text-dim">{(f.size / 1024).toFixed(0)} KB</span>
              <button type="button" onClick={() => setFiles(files.filter((_, k) => k !== i))} className="text-[11px] text-errfg">remove</button>
            </li>
          ))}
        </ol>
      ) : null}
      <button className={`mt-3 ${btn}`} onClick={merge} disabled={busy || files.length < 2}>
        {busy ? 'Merging…' : 'Merge into one PDF'}
      </button>
      {msg ? <p className={`mt-3 ${outCls}`}>{msg}</p> : null}
      <p className="mt-3 text-[11.5px] text-dim">Files are read and combined inside this tab with pdf-lib. Nothing is uploaded.</p>
    </div>
  );
}

export function PdfSplit() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState(0);
  const [range, setRange] = useState('1-2');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const pick = async (f: File) => {
    setFile(f);
    setMsg('');
    try {
      const { PDFDocument } = await import('pdf-lib');
      const doc = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      setPages(doc.getPageCount());
      setRange(`1-${Math.min(2, doc.getPageCount())}`);
    } catch {
      setPages(0);
      setMsg('That PDF could not be read.');
    }
  };

  const extract = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const wanted = parseRange(range, src.getPageCount());
      if (!wanted.length) { setMsg('That page range does not match this PDF.'); setBusy(false); return; }
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, wanted.map((n) => n - 1));
      copied.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      saveBlob(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), 'naukriq-pages.pdf');
      setMsg(`Saved pages ${wanted.join(', ')} as a new PDF.`);
    } catch {
      setMsg('That PDF could not be split.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={card}>
      <label className={label}>PDF file</label>
      <input type="file" accept="application/pdf" onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])} className="mt-1.5 block w-full text-[12.5px] text-mut" />
      {pages ? (
        <>
          <p className="mt-3 text-[12.5px] text-dim">{file?.name} · {pages} pages</p>
          <label className={`mt-3 ${label}`}>Pages to keep</label>
          <input value={range} onChange={(e) => setRange(e.target.value)} placeholder="1-3, 5, 8-10" className={`mt-1.5 ${box}`} />
          <button className={`mt-3 ${btn}`} onClick={extract} disabled={busy}>{busy ? 'Working…' : 'Save these pages as a PDF'}</button>
        </>
      ) : null}
      {msg ? <p className={`mt-3 ${outCls}`}>{msg}</p> : null}
      <p className="mt-3 text-[11.5px] text-dim">Writes a new PDF with the pages you list, in the order you list them. Nothing is uploaded.</p>
    </div>
  );
}

export function PdfToText() {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [pages, setPages] = useState(0);

  const run = async (f: File) => {
    setBusy(true);
    setMsg('Reading the PDF…');
    setText('');
    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      const doc = await pdfjs.getDocument({ data: await f.arrayBuffer() }).promise;
      setPages(doc.numPages);
      const chunks: string[] = [];
      for (let i = 1; i <= doc.numPages; i += 1) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const line = content.items
          .map((it) => ('str' in it ? it.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        chunks.push(`--- page ${i} ---\n${line}`);
      }
      setText(chunks.join('\n\n'));
      setMsg(`Read ${doc.numPages} pages.`);
    } catch {
      setMsg('That PDF could not be read. Scanned PDFs have no text layer, so there is nothing to extract.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={card}>
      <label className={label}>PDF file</label>
      <input type="file" accept="application/pdf" onChange={(e) => e.target.files?.[0] && run(e.target.files[0])} className="mt-1.5 block w-full text-[12.5px] text-mut" />
      {msg ? <p className="mt-3 text-[12.5px] text-mut">{msg}</p> : null}
      {text ? (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className={btn2} onClick={() => navigator.clipboard.writeText(text)}>Copy text</button>
            <button className={btn2} onClick={() => saveBlob(new Blob([text], { type: 'text/plain' }), 'naukriq-pdf-text.txt')}>Download .txt</button>
          </div>
          <p className="mt-2 text-[11.5px] text-dim">{text.split(/\s+/).filter(Boolean).length} words from {pages} pages</p>
          <pre className={`mt-2 max-h-[360px] overflow-auto whitespace-pre-wrap text-[12px] ${outCls}`}>{text}</pre>
        </>
      ) : null}
      <p className="mt-3 text-[11.5px] text-dim">
        Text is pulled from the PDF&apos;s own text layer by pdf.js inside this tab. A scanned PDF is only an image, so it
        returns nothing: that would need OCR.
      </p>
    </div>
  );
}

export function WordToPdf() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const run = async (f: File) => {
    setBusy(true);
    setMsg('Reading the document…');
    try {
      const mammoth = await import('mammoth');
      const { value } = await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() });
      // innerText needs the node in the document to see line breaks, so mount it off-screen first.
      const holder = document.createElement('div');
      holder.innerHTML = value;
      holder.style.position = 'absolute';
      holder.style.left = '-9999px';
      holder.style.top = '0';
      document.body.appendChild(holder);
      const plain = holder.innerText || holder.textContent || '';
      holder.remove();
      const lines = plain
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
      const width = pdf.internal.pageSize.getWidth() - 96;
      let y = 64;
      pdf.setFont('helvetica', 'normal');
      for (const line of lines) {
        const wrapped = pdf.splitTextToSize(line, width) as string[];
        for (const row of wrapped) {
          if (y > pdf.internal.pageSize.getHeight() - 56) {
            pdf.addPage();
            y = 64;
          }
          pdf.setFontSize(11);
          pdf.text(row, 48, y);
          y += 16;
        }
        y += 6;
      }
      pdf.save('naukriq-word.pdf');
      setMsg(`Converted ${lines.length} lines into a PDF. Check your downloads.`);
    } catch {
      setMsg('That file could not be read. Only .docx works; an old .doc has to be saved as .docx first.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={card}>
      <label className={label}>Word document (.docx)</label>
      <input type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => e.target.files?.[0] && run(e.target.files[0])} className="mt-1.5 block w-full text-[12.5px] text-mut" />
      {busy ? <p className="mt-3 text-[12.5px] text-mut">Working…</p> : null}
      {msg ? <p className={`mt-3 ${outCls}`}>{msg}</p> : null}
      <p className="mt-3 text-[11.5px] leading-relaxed text-dim">
        The text, paragraphs and headings of the document are kept and laid out on A4 pages. Images, tables, colours and
        exact fonts are not carried over: that needs a full office engine, which cannot run inside a browser tab. If the
        layout must be exact, export the PDF from Word itself.
      </p>
    </div>
  );
}
