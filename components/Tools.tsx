'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

const box = 'rounded-xl border border-line bg-surf p-4 shadow-[0_1px_2px_rgba(20,20,20,0.04)]';
const field = 'mt-1.5 w-full rounded-lg border border-line bg-surf2 px-3 py-2 text-[13.5px] text-txt outline-none focus:border-ink';
const label = 'block text-[11px] font-medium uppercase tracking-wide text-dim';
const btn = 'rounded-full bg-ink px-4 py-2 text-[12.5px] font-semibold text-onink hover:opacity-90';
const btnGhost = 'rounded-full border border-line px-4 py-2 text-[12.5px] font-medium text-mut hover:bg-surf2';

/* ---------------- Calculator ---------------- */
export function Calculator() {
  const [expr, setExpr] = useState('');
  const [out, setOut] = useState('0');

  const press = (k: string) => {
    if (k === 'C') { setExpr(''); setOut('0'); return; }
    if (k === '=') {
      try {
        const clean = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
        if (!/^[0-9+\-*/.() %]+$/.test(clean)) throw new Error('bad');
        // eslint-disable-next-line no-new-func
        const v = Function(`"use strict";return (${clean})`)();
        setOut(Number.isFinite(v) ? String(Math.round(v * 1e10) / 1e10) : 'Error');
      } catch { setOut('Error'); }
      return;
    }
    setExpr((e) => e + k);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, string> = { '*': '×', '/': '÷', '-': '−', '+': '+', '.': '.', '(': '(', ')': ')', '%': '%' };
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (map[e.key]) press(map[e.key]);
      else if (e.key === 'Enter' || e.key === '=') press('=');
      else if (e.key === 'Backspace') setExpr((x) => x.slice(0, -1));
      else if (e.key.toLowerCase() === 'c' || e.key === 'Escape') press('C');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expr]);

  const keys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '%', '+', '(', ')', 'C', '='];
  return (
    <div className={box}>
      <div className="rounded-lg bg-surf2 px-3 py-3 text-right">
        <div className="min-h-[18px] truncate text-[12.5px] text-dim">{expr || '\u00a0'}</div>
        <div className="mt-1 text-[28px] font-semibold tabular-nums text-txt">{out}</div>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {keys.map((k) => (
          <button
            key={k}
            onClick={() => press(k)}
            className={`h-11 rounded-lg text-[15px] font-semibold transition-colors ${
              k === '=' ? 'bg-ink text-onink hover:opacity-90' : k === 'C' ? 'bg-errbg text-errfg hover:opacity-90' : 'border border-line bg-surf2 text-txt hover:bg-chip'
            } ${k === '0' ? '' : ''}`}
          >
            {k}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-dim">Keyboard bhi chalta hai: digits, + − * /, Enter = barabar, Backspace mitane ke liye, C clear.</p>
    </div>
  );
}

/* ---------------- Word counter ---------------- */
export function WordCounter() {
  const [text, setText] = useState('');
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const sentences = text.trim() ? (text.match(/[.!?]+(\s|$)/g) || []).length || (text.trim() ? 1 : 0) : 0;
  const paras = text.trim() ? text.trim().split(/\n\s*\n/).filter(Boolean).length : 0;
  const stats: [string, string][] = [
    ['Words', String(words)],
    ['Characters', String(text.length)],
    ['Characters (no spaces)', String(text.replace(/\s/g, '').length)],
    ['Sentences', String(sentences)],
    ['Paragraphs', String(paras)],
    ['Reading time', `${Math.max(1, Math.round(words / 200))} min`],
  ];
  return (
    <div className={box}>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} placeholder="Yahan apna text paste kariye…" className={field} />
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-lg border border-line bg-surf2 px-3 py-2">
            <div className="text-[10.5px] uppercase tracking-wide text-dim">{k}</div>
            <div className="mt-0.5 text-[18px] font-semibold tabular-nums text-txt">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Text case ---------------- */
export function TextCase() {
  const [text, setText] = useState('');
  const ops: [string, (s: string) => string][] = [
    ['UPPER CASE', (s) => s.toUpperCase()],
    ['lower case', (s) => s.toLowerCase()],
    ['Title Case', (s) => s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase())],
    ['Sentence case', (s) => s.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, (c) => c.toUpperCase())],
    ['slug-form', (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')],
    ['aLtErNaTiNg', (s) => s.split('').map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join('')],
  ];
  return (
    <div className={box}>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder="Text likhiye ya paste kariye…" className={field} />
      <div className="mt-3 flex flex-wrap gap-2">
        {ops.map(([name, fn]) => (
          <button key={name} onClick={() => setText(fn(text))} className={btnGhost}>{name}</button>
        ))}
        <button onClick={() => setText('')} className={btnGhost}>Clear</button>
      </div>
      <button onClick={() => navigator.clipboard?.writeText(text)} className={`${btn} mt-3`}>Copy text</button>
    </div>
  );
}

/* ---------------- Password generator ---------------- */
export function PasswordGenerator() {
  const [len, setLen] = useState(16);
  const [upper, setUpper] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [pw, setPw] = useState('');

  const gen = () => {
    let pool = 'abcdefghijkmnopqrstuvwxyz';
    if (upper) pool += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    if (digits) pool += '23456789';
    if (symbols) pool += '!@#$%^&*-_=+?';
    const arr = new Uint32Array(len);
    crypto.getRandomValues(arr);
    setPw(Array.from(arr, (n) => pool[n % pool.length]).join(''));
  };
  useEffect(gen, [len, upper, digits, symbols]);

  return (
    <div className={box}>
      <div className="flex items-center gap-2 rounded-lg border border-line bg-surf2 px-3 py-3">
        <code className="min-w-0 flex-1 break-all text-[15px] font-semibold text-txt">{pw}</code>
        <button onClick={() => navigator.clipboard?.writeText(pw)} className="shrink-0 rounded-full bg-ink px-3 py-1.5 text-[11.5px] font-semibold text-onink">Copy</button>
      </div>
      <label className={`${label} mt-4`}>Length: {len}</label>
      <input type="range" min={8} max={48} value={len} onChange={(e) => setLen(Number(e.target.value))} className="mt-1.5 w-full" />
      <div className="mt-3 flex flex-wrap gap-4 text-[12.5px] text-mut">
        <label className="flex items-center gap-2"><input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} /> Capital letters</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={digits} onChange={(e) => setDigits(e.target.checked)} /> Numbers</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={symbols} onChange={(e) => setSymbols(e.target.checked)} /> Symbols</label>
      </div>
      <button onClick={gen} className={`${btn} mt-3`}>Generate again</button>
      <p className="mt-2 text-[11px] text-dim">Password aapke browser me banta hai. Kahin save ya upload nahi hota.</p>
    </div>
  );
}

/* ---------------- Percentage ---------------- */
export function Percentage() {
  const [a, setA] = useState('15');
  const [b, setB] = useState('250');
  const [x, setX] = useState('40');
  const [y, setY] = useState('160');
  const na = Number(a) || 0, nb = Number(b) || 0, nx = Number(x) || 0, ny = Number(y) || 0;
  const pctOf = (na / 100) * nb;
  const whatPct = ny ? (nx / ny) * 100 : 0;
  const change = nx ? ((ny - nx) / nx) * 100 : 0;
  return (
    <div className="space-y-2.5">
      <div className={box}>
        <h3 className="text-[13px] font-semibold text-txt">X% of Y</h3>
        <div className="mt-2 flex flex-wrap items-end gap-2 text-[13px] text-mut">
          <span><input value={a} onChange={(e) => setA(e.target.value)} className={`${field} w-24`} inputMode="decimal" /> %</span>
          <span>of</span>
          <input value={b} onChange={(e) => setB(e.target.value)} className={`${field} w-32`} inputMode="decimal" />
          <span>= <b className="text-[16px] text-txt">{pctOf.toLocaleString('en-US', { maximumFractionDigits: 4 })}</b></span>
        </div>
      </div>
      <div className={box}>
        <h3 className="text-[13px] font-semibold text-txt">X is what percent of Y</h3>
        <div className="mt-2 flex flex-wrap items-end gap-2 text-[13px] text-mut">
          <input value={x} onChange={(e) => setX(e.target.value)} className={`${field} w-28`} inputMode="decimal" />
          <span>is what % of</span>
          <input value={y} onChange={(e) => setY(e.target.value)} className={`${field} w-28`} inputMode="decimal" />
          <span>= <b className="text-[16px] text-txt">{whatPct.toFixed(2)}%</b></span>
        </div>
      </div>
      <div className={box}>
        <h3 className="text-[13px] font-semibold text-txt">Change from X to Y</h3>
        <p className="mt-2 text-[13px] text-mut">
          {nx} → {ny} = <b className="text-[16px] text-txt">{change.toFixed(2)}%</b> {change >= 0 ? 'increase' : 'decrease'}
        </p>
      </div>
    </div>
  );
}

/* ---------------- Age calculator ---------------- */
export function AgeCalculator() {
  const today = new Date().toISOString().slice(0, 10);
  const [dob, setDob] = useState('2001-01-01');
  const [to, setTo] = useState(today);
  const res = useMemo(() => {
    const d1 = new Date(dob), d2 = new Date(to);
    if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime()) || d1 > d2) return null;
    let years = d2.getFullYear() - d1.getFullYear();
    let months = d2.getMonth() - d1.getMonth();
    let days = d2.getDate() - d1.getDate();
    if (days < 0) { months -= 1; days += new Date(d2.getFullYear(), d2.getMonth(), 0).getDate(); }
    if (months < 0) { years -= 1; months += 12; }
    const totalDays = Math.floor((d2.getTime() - d1.getTime()) / 86400000);
    return { years, months, days, totalDays, weeks: Math.floor(totalDays / 7) };
  }, [dob, to]);
  return (
    <div className={box}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className={label}>Date of birth</label><input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className={field} /></div>
        <div><label className={label}>Age on</label><input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={field} /></div>
      </div>
      {res ? (
        <>
          <div className="mt-4 rounded-lg bg-surf2 px-4 py-3">
            <div className="text-[26px] font-semibold text-txt">{res.years} years, {res.months} months, {res.days} days</div>
            <div className="mt-1 text-[12px] text-dim">{res.totalDays.toLocaleString('en-US')} days · {res.weeks.toLocaleString('en-US')} weeks</div>
          </div>
        </>
      ) : (
        <p className="mt-3 text-[12.5px] text-errfg">Date of birth, age wali date se pehle honi chahiye.</p>
      )}
    </div>
  );
}

/* ---------------- Unit converter ---------------- */
const UNITS: Record<string, [string, number][]> = {
  Length: [['metre', 1], ['kilometre', 1000], ['centimetre', 0.01], ['millimetre', 0.001], ['mile', 1609.344], ['yard', 0.9144], ['foot', 0.3048], ['inch', 0.0254]],
  Weight: [['kilogram', 1], ['gram', 0.001], ['tonne', 1000], ['pound', 0.45359237], ['ounce', 0.028349523125]],
  Data: [['megabyte', 1], ['kilobyte', 0.001], ['gigabyte', 1000], ['terabyte', 1e6], ['byte', 1e-6]],
};
export function UnitConverter() {
  const [kind, setKind] = useState<keyof typeof UNITS>('Length');
  const [val, setVal] = useState('1');
  const [from, setFrom] = useState('metre');
  const [to, setTo] = useState('kilometre');
  const [tempFrom, setTempFrom] = useState('C');
  const [tempTo, setTempTo] = useState('F');
  const units = UNITS[kind];

  useEffect(() => { setFrom(UNITS[kind][0][0]); setTo(UNITS[kind][1][0]); }, [kind]);

  const n = Number(val) || 0;
  let result: number;
  if (kind === 'Temperature') {
    const c = tempFrom === 'C' ? n : tempFrom === 'F' ? ((n - 32) * 5) / 9 : n - 273.15;
    result = tempTo === 'C' ? c : tempTo === 'F' ? (c * 9) / 5 + 32 : c + 273.15;
  } else {
    const f = units.find(([u]) => u === from)?.[1] || 1;
    const t = units.find(([u]) => u === to)?.[1] || 1;
    result = (n * f) / t;
  }

  return (
    <div className={box}>
      <div className="flex flex-wrap gap-2">
        {[...Object.keys(UNITS), 'Temperature'].map((k) => (
          <button key={k} onClick={() => setKind(k as keyof typeof UNITS)} className={kind === k ? 'rounded-full bg-ink px-3.5 py-1.5 text-[12px] font-semibold text-onink' : btnGhost}>{k}</button>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label className={label}>Value</label>
          <input value={val} onChange={(e) => setVal(e.target.value)} inputMode="decimal" className={field} />
          {kind === 'Temperature' ? (
            <select value={tempFrom} onChange={(e) => setTempFrom(e.target.value)} className={field}>
              <option value="C">Celsius</option><option value="F">Fahrenheit</option><option value="K">Kelvin</option>
            </select>
          ) : (
            <select value={from} onChange={(e) => setFrom(e.target.value)} className={field}>
              {units.map(([u]) => <option key={u} value={u}>{u}</option>)}
            </select>
          )}
        </div>
        <div>
          <label className={label}>Result</label>
          <div className="mt-1.5 rounded-lg border border-line bg-surf2 px-3 py-2 text-[15px] font-semibold tabular-nums text-txt">{result.toLocaleString('en-US', { maximumFractionDigits: 6 })}</div>
          {kind === 'Temperature' ? (
            <select value={tempTo} onChange={(e) => setTempTo(e.target.value)} className={field}>
              <option value="C">Celsius</option><option value="F">Fahrenheit</option><option value="K">Kelvin</option>
            </select>
          ) : (
            <select value={to} onChange={(e) => setTo(e.target.value)} className={field}>
              {units.map(([u]) => <option key={u} value={u}>{u}</option>)}
            </select>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- QR code ---------------- */
export function QrCode() {
  const [text, setText] = useState('https://naukriq.me');
  const [dataUrl, setDataUrl] = useState('');
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!text.trim()) { setDataUrl(''); return; }
      const mod = await import('qrcode');
      const url = await mod.toDataURL(text, { width: 512, margin: 1, color: { dark: '#141414', light: '#FFFFFF' } });
      if (alive) setDataUrl(url);
    })();
    return () => { alive = false; };
  }, [text]);
  return (
    <div className={box}>
      <label className={label}>Link ya text</label>
      <input value={text} onChange={(e) => setText(e.target.value)} className={field} placeholder="https://…" />
      <div className="mt-4 flex flex-col items-center gap-3">
        {dataUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dataUrl} alt="QR code" width={220} height={220} className="rounded-lg border border-line bg-surf p-2" />
            <a href={dataUrl} download="naukriq-qr.png" className={btn}>Download PNG</a>
          </>
        ) : (
          <div className="grid h-[220px] w-[220px] place-items-center rounded-lg border border-dashed border-line text-[12px] text-dim">QR yahan banega</div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Image to PDF ---------------- */
export function ImageToPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const add = (list: FileList | null) => {
    if (!list) return;
    const imgs = Array.from(list).filter((f) => f.type.startsWith('image/'));
    setFiles((prev) => [...prev, ...imgs]);
  };

  const make = async () => {
    if (!files.length) return;
    setBusy(true);
    setErr(null);
    try {
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
      for (let i = 0; i < files.length; i += 1) {
        const dataUrl = await new Promise<string>((res, rej) => {
          const fr = new FileReader();
          fr.onload = () => res(String(fr.result));
          fr.onerror = rej;
          fr.readAsDataURL(files[i]);
        });
        const img = await new Promise<HTMLImageElement>((res, rej) => {
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = rej;
          im.src = dataUrl;
        });
        const pw = pdf.internal.pageSize.getWidth();
        const ph = pdf.internal.pageSize.getHeight();
        const margin = 24;
        const scale = Math.min((pw - margin * 2) / img.width, (ph - margin * 2) / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        if (i > 0) pdf.addPage();
        pdf.addImage(dataUrl, 'JPEG', (pw - w) / 2, (ph - h) / 2, w, h);
      }
      pdf.save('naukriq-images.pdf');
    } catch {
      setErr('PDF nahi ban paya. Koi aur image try kariye (JPG ya PNG).');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={box}>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className="cursor-pointer rounded-lg border border-dashed border-line bg-surf2 px-4 py-8 text-center"
      >
        <p className="text-[13px] font-medium text-txt">Images yahan drop kariye, ya click karke chuniye</p>
        <p className="mt-1 text-[11.5px] text-dim">JPG, PNG, WebP. Kuch upload nahi hota - sab browser me banta hai.</p>
        <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => add(e.target.files)} />
      </div>
      {files.length ? (
        <>
          <ol className="mt-3 space-y-1.5">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-lg border border-line bg-surf2 px-3 py-1.5 text-[12px] text-mut">
                <span className="tabular-nums text-dim">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-txt">{f.name}</span>
                <button onClick={() => setFiles((p) => p.filter((_, j) => j !== i))} className="text-[11px] text-errfg">Remove</button>
              </li>
            ))}
          </ol>
          <div className="mt-3 flex gap-2">
            <button onClick={make} disabled={busy} className={`${btn} disabled:opacity-60`}>{busy ? 'Ban raha hai…' : 'Make PDF'}</button>
            <button onClick={() => setFiles([])} className={btnGhost}>Clear</button>
          </div>
        </>
      ) : null}
      {err ? <p className="mt-2 text-[12px] text-errfg">{err}</p> : null}
    </div>
  );
}
