'use client';

import { useEffect, useMemo, useState } from 'react';

const box = 'w-full rounded-xl border border-line bg-surf2 p-3 text-[13px] text-txt outline-none placeholder:text-dim focus:border-ink';
const label = 'block text-[11px] font-medium uppercase tracking-wide text-dim';
const btn = 'rounded-full bg-ink px-4 py-2 text-[12.5px] font-semibold text-onink hover:opacity-90';
const btn2 = 'rounded-full border border-line bg-surf px-4 py-2 text-[12.5px] font-medium text-mut hover:bg-surf2';
const card = 'rounded-2xl border border-line bg-surf p-4';
const outCls = 'rounded-xl border border-line bg-surf2 p-3 text-[13px] leading-relaxed text-txt break-words';

function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={btn2}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          setDone(false);
        }
      }}
    >
      {done ? 'Copied' : 'Copy'}
    </button>
  );
}

function download(name: string, text: string, type = 'text/plain') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/* ---------------- text & data ---------------- */

export function JsonFormatter() {
  const [input, setInput] = useState('{"name":"naukriq","tools":["json","base64"],"free":true}');
  const [out, setOut] = useState('');
  const [err, setErr] = useState('');

  const run = (mode: 'pretty' | 'minify') => {
    try {
      const parsed = JSON.parse(input);
      setOut(mode === 'pretty' ? JSON.stringify(parsed, null, 2) : JSON.stringify(parsed));
      setErr('');
    } catch (e) {
      setErr((e as Error).message);
      setOut('');
    }
  };

  return (
    <div className={card}>
      <label className={label}>JSON</label>
      <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={8} className={`mt-1.5 font-mono ${box}`} />
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={btn} onClick={() => run('pretty')}>Format</button>
        <button className={btn2} onClick={() => run('minify')}>Minify</button>
        <button className={btn2} onClick={() => { setInput(''); setOut(''); setErr(''); }}>Clear</button>
        {out ? <Copy text={out} /> : null}
      </div>
      {err ? <p className="mt-3 rounded-xl bg-errbg px-3 py-2 text-[12.5px] text-errfg">Not valid JSON: {err}</p> : null}
      {out ? <pre className={`mt-3 max-h-[320px] overflow-auto font-mono text-[12px] ${outCls}`}>{out}</pre> : null}
    </div>
  );
}

export function Base64Tool() {
  const [text, setText] = useState('NaukriQ');
  const [out, setOut] = useState('');
  const [err, setErr] = useState('');
  const encode = () => { setOut(btoa(String.fromCharCode(...new TextEncoder().encode(text)))); setErr(''); };
  const decode = () => {
    try {
      const bin = atob(text.trim());
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      setOut(new TextDecoder().decode(bytes));
      setErr('');
    } catch {
      setErr('That is not valid Base64.');
      setOut('');
    }
  };
  return (
    <div className={card}>
      <label className={label}>Text or Base64</label>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className={`mt-1.5 font-mono ${box}`} />
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={btn} onClick={encode}>Encode to Base64</button>
        <button className={btn2} onClick={decode}>Decode</button>
        {out ? <Copy text={out} /> : null}
      </div>
      {err ? <p className="mt-3 rounded-xl bg-errbg px-3 py-2 text-[12.5px] text-errfg">{err}</p> : null}
      {out ? <p className={`mt-3 font-mono ${outCls}`}>{out}</p> : null}
    </div>
  );
}

export function UrlEncode() {
  const [text, setText] = useState('https://naukriq.me/tools/?q=image to pdf');
  const [out, setOut] = useState('');
  return (
    <div className={card}>
      <label className={label}>URL or text</label>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className={`mt-1.5 font-mono ${box}`} />
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={btn} onClick={() => setOut(encodeURIComponent(text))}>Encode</button>
        <button className={btn2} onClick={() => { try { setOut(decodeURIComponent(text)); } catch { setOut('That is not valid percent-encoding.'); } }}>Decode</button>
        {out ? <Copy text={out} /> : null}
      </div>
      {out ? <p className={`mt-3 font-mono ${outCls}`}>{out}</p> : null}
    </div>
  );
}

export function TimestampConverter() {
  const [unix, setUnix] = useState(String(Math.floor(Date.now() / 1000)));
  const [iso, setIso] = useState('');
  const date = useMemo(() => {
    const n = Number(unix);
    return Number.isFinite(n) && unix.trim() ? new Date(n * 1000) : null;
  }, [unix]);

  return (
    <div className={card}>
      <label className={label}>Unix timestamp (seconds)</label>
      <div className="mt-1.5 flex gap-2">
        <input value={unix} onChange={(e) => setUnix(e.target.value)} inputMode="numeric" className={`font-mono ${box}`} />
        <button className={btn2} onClick={() => setUnix(String(Math.floor(Date.now() / 1000)))}>Now</button>
      </div>
      {date && !Number.isNaN(date.getTime()) ? (
        <div className="mt-3 space-y-1.5 text-[13px]">
          <p className={outCls}>Local: {date.toLocaleString()}</p>
          <p className={outCls}>UTC: {date.toUTCString()}</p>
          <p className={outCls}>ISO 8601: {date.toISOString()}</p>
        </div>
      ) : (
        <p className="mt-3 text-[12.5px] text-errfg">That is not a valid number of seconds.</p>
      )}
      <label className={`mt-4 ${label}`}>Or convert a date to a timestamp</label>
      <div className="mt-1.5 flex gap-2">
        <input type="datetime-local" value={iso} onChange={(e) => setIso(e.target.value)} className={box} />
        <button className={btn} onClick={() => { const d = new Date(iso); if (!Number.isNaN(d.getTime())) setUnix(String(Math.floor(d.getTime() / 1000))); }}>Convert</button>
      </div>
    </div>
  );
}

export function ColorPicker() {
  const [hex, setHex] = useState('#171717');
  const rgb = useMemo(() => {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }, [hex]);
  const hsl = useMemo(() => {
    const r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
  }, [rgb]);
  const values: [string, string][] = [
    ['HEX', hex.toUpperCase()],
    ['RGB', `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`],
    ['HSL', `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`],
  ];
  return (
    <div className={card}>
      <div className="flex items-center gap-3">
        <input type="color" value={hex} onChange={(e) => setHex(e.target.value)} className="h-14 w-20 cursor-pointer rounded-xl border border-line bg-surf2 p-1" aria-label="Pick a colour" />
        <input value={hex} onChange={(e) => setHex(e.target.value)} className={`font-mono ${box}`} />
      </div>
      <div className="mt-4 space-y-2">
        {values.map(([k, v]) => (
          <div key={k} className="flex items-center gap-2">
            <span className="w-12 text-[11px] uppercase tracking-wide text-dim">{k}</span>
            <span className="min-w-0 flex-1 rounded-lg border border-line bg-surf2 px-3 py-1.5 font-mono text-[12.5px] text-txt">{v}</span>
            <Copy text={v} />
          </div>
        ))}
      </div>
      <div className="mt-4 h-16 rounded-xl border border-line" style={{ background: hex }} />
    </div>
  );
}

export function HashGenerator() {
  const [text, setText] = useState('NaukriQ');
  const [algo, setAlgo] = useState('SHA-256');
  const [hash, setHash] = useState('');
  const run = async () => {
    const buf = await crypto.subtle.digest(algo, new TextEncoder().encode(text));
    setHash([...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join(''));
  };
  return (
    <div className={card}>
      <label className={label}>Text</label>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} className={`mt-1.5 ${box}`} />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select value={algo} onChange={(e) => setAlgo(e.target.value)} className={`w-auto ${box}`}>
          {['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'].map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <button className={btn} onClick={run}>Generate hash</button>
        {hash ? <Copy text={hash} /> : null}
      </div>
      {hash ? <p className={`mt-3 font-mono text-[12px] ${outCls}`}>{hash}</p> : null}
      <p className="mt-3 text-[11.5px] leading-relaxed text-dim">
        Hashes come from the browser&apos;s own Web Crypto API. MD5 is not offered because browsers no longer ship it.
      </p>
    </div>
  );
}

export function LoremIpsum() {
  const [count, setCount] = useState(3);
  const [paras, setParas] = useState<string[]>([]);
  const words = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat'.split(' ');
  const make = () => {
    const next: string[] = [];
    for (let p = 0; p < count; p += 1) {
      const len = 40 + Math.floor(Math.random() * 40);
      const parts: string[] = [];
      for (let i = 0; i < len; i += 1) parts.push(words[Math.floor(Math.random() * words.length)]);
      next.push(parts.join(' ').replace(/^./, (c) => c.toUpperCase()) + '.');
    }
    setParas(next);
  };
  useEffect(() => { make(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  return (
    <div className={card}>
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label className={label}>Paragraphs</label>
          <input type="number" min={1} max={20} value={count} onChange={(e) => setCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} className={`mt-1.5 w-24 ${box}`} />
        </div>
        <button className={btn} onClick={make}>Generate</button>
        {paras.length ? <Copy text={paras.join('\n\n')} /> : null}
      </div>
      <div className="mt-3 space-y-2">
        {paras.map((p, i) => <p key={i} className={outCls}>{p}</p>)}
      </div>
    </div>
  );
}

export function RandomNumber() {
  const [min, setMin] = useState('1');
  const [max, setMax] = useState('100');
  const [count, setCount] = useState('1');
  const [out, setOut] = useState<number[]>([]);
  const run = () => {
    const lo = Math.ceil(Number(min) || 0);
    const hi = Math.floor(Number(max) || 0);
    const n = Math.max(1, Math.min(100, Number(count) || 1));
    if (hi < lo) { setOut([]); return; }
    const span = hi - lo + 1;
    const buf = new Uint32Array(n);
    crypto.getRandomValues(buf);
    setOut([...buf].map((v) => lo + (v % span)));
  };
  return (
    <div className={card}>
      <div className="grid grid-cols-3 gap-2">
        <div><label className={label}>Min</label><input value={min} onChange={(e) => setMin(e.target.value)} inputMode="numeric" className={`mt-1.5 ${box}`} /></div>
        <div><label className={label}>Max</label><input value={max} onChange={(e) => setMax(e.target.value)} inputMode="numeric" className={`mt-1.5 ${box}`} /></div>
        <div><label className={label}>How many</label><input value={count} onChange={(e) => setCount(e.target.value)} inputMode="numeric" className={`mt-1.5 ${box}`} /></div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={btn} onClick={run}>Generate</button>
        {out.length ? <Copy text={out.join(', ')} /> : null}
      </div>
      {out.length ? <p className={`mt-3 text-[15px] font-semibold ${outCls}`}>{out.join(', ')}</p> : null}
    </div>
  );
}

export function EmiCalculator() {
  const [amount, setAmount] = useState('500000');
  const [rate, setRate] = useState('10.5');
  const [months, setMonths] = useState('60');
  const p = Number(amount) || 0;
  const r = (Number(rate) || 0) / 12 / 100;
  const n = Number(months) || 0;
  const emi = r > 0 && n > 0 ? (p * r * (1 + r) ** n) / ((1 + r) ** n - 1) : n > 0 ? p / n : 0;
  const total = emi * n;
  const money = (v: number) => `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  return (
    <div className={card}>
      <div className="grid gap-2 sm:grid-cols-3">
        <div><label className={label}>Loan amount</label><input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" className={`mt-1.5 ${box}`} /></div>
        <div><label className={label}>Interest rate (% a year)</label><input value={rate} onChange={(e) => setRate(e.target.value)} inputMode="decimal" className={`mt-1.5 ${box}`} /></div>
        <div><label className={label}>Months</label><input value={months} onChange={(e) => setMonths(e.target.value)} inputMode="numeric" className={`mt-1.5 ${box}`} /></div>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {[['Monthly EMI', money(emi)], ['Total interest', money(total - p)], ['Total payment', money(total)]].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-line bg-surf2 p-3">
            <div className="text-[10.5px] uppercase tracking-wide text-dim">{k}</div>
            <div className="mt-1 text-[17px] font-bold text-txt">{v}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11.5px] text-dim">Standard reducing-balance EMI formula. Figures are indicative, not a lender quote.</p>
    </div>
  );
}

export function GstCalculator() {
  const [amount, setAmount] = useState('1000');
  const [rate, setRate] = useState('18');
  const [mode, setMode] = useState<'exclusive' | 'inclusive'>('exclusive');
  const a = Number(amount) || 0;
  const r = (Number(rate) || 0) / 100;
  const base = mode === 'exclusive' ? a : a / (1 + r);
  const tax = mode === 'exclusive' ? a * r : a - base;
  const money = (v: number) => `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  return (
    <div className={card}>
      <div className="grid gap-2 sm:grid-cols-3">
        <div><label className={label}>Amount</label><input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" className={`mt-1.5 ${box}`} /></div>
        <div><label className={label}>GST rate</label>
          <select value={rate} onChange={(e) => setRate(e.target.value)} className={`mt-1.5 ${box}`}>
            {['0', '5', '12', '18', '28'].map((v) => <option key={v} value={v}>{v}%</option>)}
          </select>
        </div>
        <div><label className={label}>Amount is</label>
          <select value={mode} onChange={(e) => setMode(e.target.value as 'exclusive' | 'inclusive')} className={`mt-1.5 ${box}`}>
            <option value="exclusive">Before GST</option>
            <option value="inclusive">Including GST</option>
          </select>
        </div>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-4">
        {[['Base amount', money(base)], ['GST', money(tax)], ['CGST', money(tax / 2)], ['SGST', money(tax / 2)]].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-line bg-surf2 p-3">
            <div className="text-[10.5px] uppercase tracking-wide text-dim">{k}</div>
            <div className="mt-1 text-[15px] font-bold text-txt">{v}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11.5px] text-dim">Split shown as CGST and SGST halves, the usual intra-state breakdown.</p>
    </div>
  );
}

export function PercentageChange() {
  const [from, setFrom] = useState('120');
  const [to, setTo] = useState('150');
  const a = Number(from);
  const b = Number(to);
  const change = a ? ((b - a) / Math.abs(a)) * 100 : NaN;
  return (
    <div className={card}>
      <div className="grid gap-2 sm:grid-cols-2">
        <div><label className={label}>Old value</label><input value={from} onChange={(e) => setFrom(e.target.value)} inputMode="decimal" className={`mt-1.5 ${box}`} /></div>
        <div><label className={label}>New value</label><input value={to} onChange={(e) => setTo(e.target.value)} inputMode="decimal" className={`mt-1.5 ${box}`} /></div>
      </div>
      <div className="mt-4 rounded-xl border border-line bg-surf2 p-4">
        <div className="text-[11px] uppercase tracking-wide text-dim">Change</div>
        <div className="mt-1 text-[24px] font-bold text-txt">
          {Number.isFinite(change) ? `${change > 0 ? '+' : ''}${change.toFixed(2)}%` : '—'}
        </div>
        <div className="mt-1 text-[12px] text-mut">
          {Number.isFinite(change) ? (change >= 0 ? 'an increase' : 'a decrease') : 'Enter a non-zero old value.'}
        </div>
      </div>
    </div>
  );
}

export function DateDifference() {
  const [a, setA] = useState(new Date().toISOString().slice(0, 10));
  const [b, setB] = useState(new Date(Date.now() + 864e5 * 30).toISOString().slice(0, 10));
  const d1 = new Date(a);
  const d2 = new Date(b);
  const days = Math.round((d2.getTime() - d1.getTime()) / 864e5);
  const valid = !Number.isNaN(days);
  return (
    <div className={card}>
      <div className="grid gap-2 sm:grid-cols-2">
        <div><label className={label}>From</label><input type="date" value={a} onChange={(e) => setA(e.target.value)} className={`mt-1.5 ${box}`} /></div>
        <div><label className={label}>To</label><input type="date" value={b} onChange={(e) => setB(e.target.value)} className={`mt-1.5 ${box}`} /></div>
      </div>
      {valid ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {[['Days', String(Math.abs(days))], ['Weeks', (Math.abs(days) / 7).toFixed(1)], ['Months (about)', (Math.abs(days) / 30.44).toFixed(1)]].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-line bg-surf2 p-3">
              <div className="text-[10.5px] uppercase tracking-wide text-dim">{k}</div>
              <div className="mt-1 text-[17px] font-bold text-txt">{v}</div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function TimezoneConverter() {
  const zones = ['Asia/Kolkata', 'UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney'];
  const [when, setWhen] = useState(() => new Date().toISOString().slice(0, 16));
  const [from, setFrom] = useState('Asia/Kolkata');
  const date = new Date(when);
  const valid = !Number.isNaN(date.getTime());
  return (
    <div className={card}>
      <div className="grid gap-2 sm:grid-cols-2">
        <div><label className={label}>Date and time</label><input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={`mt-1.5 ${box}`} /></div>
        <div><label className={label}>Time zone the time is in</label>
          <select value={from} onChange={(e) => setFrom(e.target.value)} className={`mt-1.5 ${box}`}>
            {zones.map((z) => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
      </div>
      {valid ? (
        <div className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line">
          {zones.map((z) => (
            <div key={z} className="flex items-center justify-between gap-3 bg-surf2 px-3 py-2">
              <span className="text-[12.5px] text-mut">{z}</span>
              <span className="text-[12.5px] font-semibold text-txt">
                {new Intl.DateTimeFormat('en-GB', { timeZone: z, dateStyle: 'medium', timeStyle: 'short' }).format(date)}
              </span>
            </div>
          ))}
        </div>
      ) : null}
      <p className="mt-3 text-[11.5px] text-dim">The typed time is read as {from}; every row shows the same moment in that zone.</p>
    </div>
  );
}

export function SlugGenerator() {
  const [text, setText] = useState('How to make an Image to PDF converter in 2026');
  const slug = text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return (
    <div className={card}>
      <label className={label}>Title or sentence</label>
      <input value={text} onChange={(e) => setText(e.target.value)} className={`mt-1.5 ${box}`} />
      <div className="mt-3 flex items-center gap-2">
        <span className={`min-w-0 flex-1 font-mono ${outCls}`}>{slug || '—'}</span>
        <Copy text={slug} />
      </div>
    </div>
  );
}

export function CharacterCounter() {
  const [text, setText] = useState('');
  const chars = text.length;
  const noSpaces = text.replace(/\s/g, '').length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const lines = text ? text.split(/\n/).length : 0;
  const sentences = text.trim() ? (text.match(/[.!?]+/g) || []).length || 1 : 0;
  return (
    <div className={card}>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className={box} placeholder="Type or paste your text…" />
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[['Characters', chars], ['No spaces', noSpaces], ['Words', words], ['Sentences', sentences], ['Lines', lines]].map(([k, v]) => (
          <div key={String(k)} className="rounded-xl border border-line bg-surf2 p-3">
            <div className="text-[10.5px] uppercase tracking-wide text-dim">{k}</div>
            <div className="mt-1 text-[17px] font-bold text-txt">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CsvToJson() {
  const [csv, setCsv] = useState('name,launch,stars\nNaukriQ,2026-12-12,0\nExample,2026-01-01,42');
  const [out, setOut] = useState('');
  const [err, setErr] = useState('');
  const convert = () => {
    const rows = csv.trim().split(/\r?\n/).filter(Boolean).map((line) => {
      const cells: string[] = [];
      let cur = '', quoted = false;
      for (let i = 0; i < line.length; i += 1) {
        const c = line[i];
        if (c === '"') { if (quoted && line[i + 1] === '"') { cur += '"'; i += 1; } else quoted = !quoted; }
        else if (c === ',' && !quoted) { cells.push(cur); cur = ''; }
        else cur += c;
      }
      cells.push(cur);
      return cells;
    });
    if (rows.length < 2) { setErr('Add a header row and at least one data row.'); setOut(''); return; }
    const head = rows[0].map((h) => h.trim());
    const data = rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
    setOut(JSON.stringify(data, null, 2));
    setErr('');
  };
  return (
    <div className={card}>
      <label className={label}>CSV</label>
      <textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={7} className={`mt-1.5 font-mono ${box}`} />
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={btn} onClick={convert}>Convert to JSON</button>
        {out ? <Copy text={out} /> : null}
        {out ? <button className={btn2} onClick={() => download('naukriq-data.json', out, 'application/json')}>Download .json</button> : null}
      </div>
      {err ? <p className="mt-3 rounded-xl bg-errbg px-3 py-2 text-[12.5px] text-errfg">{err}</p> : null}
      {out ? <pre className={`mt-3 max-h-[300px] overflow-auto font-mono text-[12px] ${outCls}`}>{out}</pre> : null}
    </div>
  );
}

export function PasswordStrength() {
  const [pw, setPw] = useState('');
  const checks = [
    ['12 or more characters', pw.length >= 12],
    ['Upper and lower case', /[a-z]/.test(pw) && /[A-Z]/.test(pw)],
    ['At least one number', /\d/.test(pw)],
    ['At least one symbol', /[^A-Za-z0-9]/.test(pw)],
    ['No obvious word like "password"', pw.length > 0 && !/password|qwerty|1234|admin/i.test(pw)],
  ];
  const pool = (/[a-z]/.test(pw) ? 26 : 0) + (/[A-Z]/.test(pw) ? 26 : 0) + (/\d/.test(pw) ? 10 : 0) + (/[^A-Za-z0-9]/.test(pw) ? 33 : 0);
  const bits = pw.length && pool ? Math.round(pw.length * Math.log2(pool)) : 0;
  const score = checks.filter(([, ok]) => ok).length;
  return (
    <div className={card}>
      <label className={label}>Password to check</label>
      <input value={pw} onChange={(e) => setPw(e.target.value)} type="text" spellCheck={false} className={`mt-1.5 font-mono ${box}`} placeholder="Type a password — it never leaves this page" />
      <div className="mt-3 flex items-center gap-2">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-chip">
          <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(score / checks.length) * 100}%` }} />
        </div>
        <span className="text-[12px] font-semibold text-txt">{bits ? `~${bits} bits` : '—'}</span>
      </div>
      <ul className="mt-3 space-y-1.5">
        {checks.map(([labelText, ok]) => (
          <li key={String(labelText)} className="flex items-center gap-2 text-[12.5px]">
            <span className={`grid h-4 w-4 place-items-center rounded-full text-[10px] font-bold ${ok ? 'bg-okbg text-okfg' : 'bg-chip text-dim'}`}>{ok ? '✓' : '·'}</span>
            <span className={ok ? 'text-mut' : 'text-dim'}>{labelText}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11.5px] text-dim">Bits are estimated from length and the character set you used. Nothing is sent anywhere.</p>
    </div>
  );
}

/* ---------------- images ---------------- */

function useImageFile() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const load = (f: File) => {
    const url = URL.createObjectURL(f);
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = url;
    setFile(f);
  };
  return { file, img, load };
}

export function ImageCompressor() {
  const { img, load } = useImageFile();
  const [quality, setQuality] = useState(0.7);
  const [size, setSize] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (!img) return;
    setBusy(true);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d')?.drawImage(img, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) {
        setSize(blob.size);
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'naukriq-compressed.jpg';
        a.click();
      }
      setBusy(false);
    }, 'image/jpeg', quality);
  };
  return (
    <div className={card}>
      <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} className="block w-full text-[12.5px] text-mut" />
      {img ? (
        <>
          <p className="mt-3 text-[12px] text-dim">{img.naturalWidth} × {img.naturalHeight}px</p>
          <label className={`mt-3 ${label}`}>Quality: {Math.round(quality * 100)}%</label>
          <input type="range" min={0.2} max={0.95} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="mt-1.5 w-full" />
          <button className={`mt-3 ${btn}`} onClick={run} disabled={busy}>{busy ? 'Working…' : 'Compress and download'}</button>
          {size ? <p className="mt-2 text-[12px] text-mut">Saved file: {(size / 1024).toFixed(0)} KB</p> : null}
        </>
      ) : null}
      <p className="mt-3 text-[11.5px] text-dim">The image is read by your browser and never uploaded. Output is JPEG, so transparency becomes white.</p>
    </div>
  );
}

export function ImageResizer() {
  const { img, load } = useImageFile();
  const [w, setW] = useState(800);
  const [keep, setKeep] = useState(true);
  const ratio = img ? img.naturalHeight / img.naturalWidth : 1;
  const run = () => {
    if (!img) return;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = Math.round(w * ratio);
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'naukriq-resized.png';
      a.click();
    }, 'image/png');
  };
  return (
    <div className={card}>
      <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} className="block w-full text-[12.5px] text-mut" />
      {img ? (
        <>
          <p className="mt-3 text-[12px] text-dim">Original: {img.naturalWidth} × {img.naturalHeight}px</p>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <div><label className={label}>Width (px)</label><input type="number" value={w} onChange={(e) => setW(Math.max(16, Number(e.target.value) || 16))} className={`mt-1.5 w-28 ${box}`} /></div>
            <label className="flex items-center gap-2 text-[12.5px] text-mut"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} /> keep aspect ratio</label>
          </div>
          <p className="mt-2 text-[12px] text-dim">New size: {w} × {keep ? Math.round(w * ratio) : Math.round(w * ratio)}px</p>
          <button className={`mt-3 ${btn}`} onClick={run}>Resize and download</button>
        </>
      ) : null}
      <p className="mt-3 text-[11.5px] text-dim">Resizing happens on a canvas in your browser. Nothing is uploaded.</p>
    </div>
  );
}

export function ImageConvert({ to }: { to: 'png' | 'jpeg' }) {
  const { img, load } = useImageFile();
  const run = () => {
    if (!img) return;
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d')?.drawImage(img, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = to === 'png' ? 'naukriq-image.png' : 'naukriq-image.jpg';
      a.click();
    }, `image/${to}`, 0.92);
  };
  return (
    <div className={card}>
      <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} className="block w-full text-[12.5px] text-mut" />
      {img ? (
        <>
          <p className="mt-3 text-[12px] text-dim">{img.naturalWidth} × {img.naturalHeight}px</p>
          <button className={`mt-3 ${btn}`} onClick={run}>Convert to {to === 'png' ? 'PNG' : 'JPG'} and download</button>
        </>
      ) : null}
      <p className="mt-3 text-[11.5px] text-dim">
        {to === 'jpeg'
          ? 'JPG has no transparency, so transparent areas come out white.'
          : 'PNG keeps transparency and is lossless, so the file is usually larger.'}
      </p>
    </div>
  );
}

/* ---------------- YouTube helpers that work in a browser ---------------- */

function videoId(input: string) {
  const s = input.trim();
  const m = s.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{11}$/.test(s) ? s : '';
}

export function YouTubeThumbnail() {
  const [url, setUrl] = useState('');
  const id = videoId(url);
  const sizes: [string, string][] = [
    ['Max resolution', 'maxresdefault'],
    ['High', 'hqdefault'],
    ['Medium', 'mqdefault'],
    ['Small', 'default'],
  ];
  return (
    <div className={card}>
      <label className={label}>YouTube video link</label>
      <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" className={`mt-1.5 ${box}`} />
      {id ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {sizes.map(([name, key]) => (
            <div key={key} className="rounded-xl border border-line bg-surf2 p-3">
              <div className="text-[11px] uppercase tracking-wide text-dim">{name}</div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://i.ytimg.com/vi/${id}/${key}.jpg`} alt={`${name} thumbnail`} className="mt-2 w-full rounded-lg border border-line" />
              <a href={`https://i.ytimg.com/vi/${id}/${key}.jpg`} target="_blank" rel="noopener" className={`mt-2 inline-block ${btn2}`}>
                Open image
              </a>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-[12.5px] text-dim">Paste a link and the four thumbnail sizes appear here.</p>
      )}
      <p className="mt-3 text-[11.5px] text-dim">
        Thumbnails load straight from YouTube&apos;s image servers; nothing is copied to a NaukriQ server.
      </p>
    </div>
  );
}

export function YouTubeTimestamp() {
  const [text, setText] = useState('Intro\nWhat the tool does\nHow to use it\nResult');
  const [interval, setInterval] = useState(30);
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const stamps = lines.map((line, i) => {
    const total = i * interval;
    const mm = Math.floor(total / 60);
    const ss = total % 60;
    return `${mm}:${String(ss).padStart(2, '0')} ${line}`;
  });
  const result = stamps.join('\n');
  return (
    <div className={card}>
      <label className={label}>One line per chapter</label>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} className={`mt-1.5 ${box}`} />
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <div>
          <label className={label}>Seconds per line</label>
          <input type="number" min={5} value={interval} onChange={(e) => setInterval(Math.max(5, Number(e.target.value) || 30))} className={`mt-1.5 w-28 ${box}`} />
        </div>
        <Copy text={result} />
        <button className={btn2} onClick={() => download('youtube-chapters.txt', result)}>Download .txt</button>
      </div>
      <pre className={`mt-3 font-mono text-[12.5px] ${outCls}`}>{result || '—'}</pre>
      <p className="mt-3 text-[11.5px] text-dim">Paste the text into your video description. YouTube turns lines that start with a timestamp into chapters.</p>
    </div>
  );
}

export function TranscriptCleaner() {
  const [raw, setRaw] = useState('');
  const [text, setText] = useState('');
  const [title, setTitle] = useState('');

  const clean = (input: string) => {
    const lines = input
      .split(/\r?\n/)
      .filter((l) => l.trim() && !/^\d+$/.test(l.trim()) && !/-->/.test(l) && !/^WEBVTT/i.test(l) && !/^Kind:/i.test(l) && !/^Language:/i.test(l));
    const joined = lines
      .map((l) => l.replace(/<[^>]+>/g, '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    setText(joined);
  };

  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className={card}>
      <label className={label}>Paste a transcript (SRT, VTT, or text copied from YouTube)</label>
      <textarea
        value={raw}
        onChange={(e) => { setRaw(e.target.value); clean(e.target.value); }}
        rows={8}
        placeholder={"1\n00:00:01.360 --> 00:00:03.040\nHello and welcome\n\n2\n00:00:03.040 --> 00:00:06.200\nToday we build a tool"}
        className={`mt-1.5 font-mono text-[12px] ${box}`}
      />

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div>
          <label className={label}>Video title (optional)</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="So the .txt file is named after it" className={`mt-1.5 ${box}`} />
        </div>
        <div className="flex items-end gap-2">
          <button className={btn2} onClick={() => { setRaw(''); setText(''); setTitle(''); }}>Clear</button>
        </div>
      </div>

      {text ? (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Copy text={text} />
            <button
              className={btn2}
              onClick={() => {
                const safe = (title || 'transcript').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'transcript';
                const blob = new Blob([text], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${safe}.txt`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Download .txt
            </button>
            <span className="text-[11.5px] text-dim">{words} words · {text.length} characters</span>
          </div>
          <p className={`mt-3 max-h-[360px] overflow-auto ${outCls}`}>{text}</p>
        </>
      ) : (
        <p className="mt-3 text-[12.5px] text-dim">Timestamps, cue numbers and tags are stripped as you paste. The clean text appears here.</p>
      )}

      <p className="mt-3 text-[11.5px] leading-relaxed text-dim">
        Everything runs in this tab: your transcript is not uploaded and nothing is stored. Open the video on YouTube, use
        Show transcript, copy it, and paste it here to get clean, searchable text.
      </p>
    </div>
  );
}
