'use client';

import { useState } from 'react';

const box = 'w-full rounded-xl border border-line bg-surf2 p-3 text-[13px] text-txt outline-none placeholder:text-dim focus:border-ink';
const label = 'block text-[11px] font-medium uppercase tracking-wide text-dim';
const btn2 = 'rounded-full border border-line bg-surf px-4 py-2 text-[12.5px] font-medium text-mut hover:bg-surf2';
const card = 'rounded-2xl border border-line bg-surf p-4';
const outCls = 'rounded-xl border border-line bg-surf2 p-3 text-[13px] leading-relaxed text-txt break-words';

// ---------- CGPA to percentage ----------

const FORMULAS = [
  { id: 'cbse', label: 'CBSE 9.5 rule (9.5 × CGPA)', calc: (c: number) => 9.5 * c },
  { id: 'plain', label: 'Plain 10× (CGPA × 10)', calc: (c: number) => c * 10 },
  { id: 'eng', label: '(CGPA − 0.75) × 10', calc: (c: number) => (c - 0.75) * 10 },
] as const;

export function CgpaPercentage() {
  const [cgpa, setCgpa] = useState('8.4');
  const [formula, setFormula] = useState<string>('cbse');
  const [mult, setMult] = useState('9.5');
  const n = Number(cgpa);
  const valid = Number.isFinite(n) && n >= 0 && n <= 10;
  const chosen = FORMULAS.find((f) => f.id === formula);
  const custom = Number(mult);
  const value = valid ? (chosen ? chosen.calc(n) : custom * n) : null;
  const shown = (v: number) => `${Math.round(v * 100) / 100}%`;

  return (
    <div className={card}>
      <label className={label} htmlFor="cgpa">Your CGPA (out of 10)</label>
      <input id="cgpa" value={cgpa} onChange={(e) => setCgpa(e.target.value)} inputMode="decimal" className={`mt-1.5 ${box}`} placeholder="8.4" />
      {!valid && cgpa !== '' ? <p className="mt-1 text-[11.5px] text-red-600">Enter a number between 0 and 10.</p> : null}

      <label className={`${label} mt-3`} htmlFor="formula">Formula</label>
      <select id="formula" value={formula} onChange={(e) => setFormula(e.target.value)} className={`mt-1.5 ${box}`}>
        {FORMULAS.map((f) => (
          <option key={f.id} value={f.id}>{f.label}</option>
        ))}
        <option value="custom">My own multiplier</option>
      </select>
      {formula === 'custom' ? (
        <input value={mult} onChange={(e) => setMult(e.target.value)} inputMode="decimal" className={`mt-2 ${box}`} placeholder="9.5" />
      ) : null}

      <div className="mt-4">
        <p className="text-[11px] uppercase tracking-wide text-dim">Percentage</p>
        <p className="text-[26px] font-bold text-txt">{value === null ? '—' : shown(value)}</p>
      </div>

      <p className="mt-4 text-[11px] uppercase tracking-wide text-dim">All three formulas at your CGPA</p>
      <div className="mt-1.5 space-y-1.5">
        {valid
          ? FORMULAS.map((f) => {
              const v = f.calc(n);
              return (
                <div key={f.id} className="flex items-center gap-2">
                  <span className="w-[46%] shrink-0 text-[12px] text-mut">{f.label}</span>
                  <span className="h-2.5 rounded-full bg-ink/70" style={{ width: `${Math.max(3, Math.min(100, v))}%` }} />
                  <span className="ml-auto text-[11.5px] text-dim">{shown(v)}</span>
                </div>
              );
            })
          : <p className="text-[12.5px] text-mut">Type a CGPA between 0 and 10 to see the three results.</p>}
      </div>
    </div>
  );
}

// ---------- Number to words ----------

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function under1000(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ''}`;
  return `${ONES[Math.floor(n / 100)]} Hundred${n % 100 ? ` ${under1000(n % 100)}` : ''}`;
}

function indianWords(n: number): string {
  if (n === 0) return 'Zero';
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7);
  const lakh = Math.floor((n % 1e7) / 1e5);
  const thousand = Math.floor((n % 1e5) / 1000);
  const rest = n % 1000;
  if (crore) parts.push(`${indianWords(crore)} Crore`);
  if (lakh) parts.push(`${under1000(lakh)} Lakh`);
  if (thousand) parts.push(`${under1000(thousand)} Thousand`);
  if (rest) parts.push(under1000(rest));
  return parts.join(' ');
}

function internationalWords(n: number): string {
  if (n === 0) return 'Zero';
  const scales: [number, string][] = [[1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']];
  const parts: string[] = [];
  let left = n;
  for (const [size, name] of scales) {
    const count = Math.floor(left / size);
    if (count) {
      parts.push(`${internationalWords(count)} ${name}`);
      left %= size;
    }
  }
  if (left) parts.push(under1000(left));
  return parts.join(' ');
}

export function NumberToWords() {
  const [raw, setRaw] = useState('12,34,567');
  const [system, setSystem] = useState<'indian' | 'international'>('indian');
  const [rupees, setRupees] = useState(true);

  const cleaned = raw.replace(/[,\s₹]/g, '');
  const num = Number(cleaned);
  const valid = cleaned !== '' && Number.isFinite(num) && num >= 0;

  let words = '';
  if (valid) {
    const whole = Math.floor(num);
    const paise = Math.round((num - whole) * 100);
    const wholeWords = system === 'indian' ? indianWords(whole) : internationalWords(whole);
    if (rupees) {
      words = `${wholeWords} Rupees${paise ? ` and ${under1000(paise)} Paise` : ''} Only`;
    } else {
      words = `${wholeWords}${paise ? ` point ${String(paise).padStart(2, '0').split('').map((d) => ONES[Number(d)] || 'Zero').join(' ')}` : ''}`;
    }
  }

  return (
    <div className={card}>
      <label className={label} htmlFor="num">Number</label>
      <input id="num" value={raw} onChange={(e) => setRaw(e.target.value)} inputMode="decimal" className={`mt-1.5 ${box}`} placeholder="12,34,567" />
      {!valid && raw !== '' ? <p className="mt-1 text-[11.5px] text-red-600">Enter a number, digits only, up to two decimals.</p> : null}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {[['1,00,000', '1,00,000'], ['12,34,567', '12,34,567'], ['1,00,00,000', '1,00,00,000'], ['15,00,000.75', '15,00,000.75']].map(([v, l]) => (
          <button key={v} type="button" className={btn2} onClick={() => setRaw(v)}>{l}</button>
        ))}
      </div>

      <label className={`${label} mt-3`} htmlFor="system">Numbering system</label>
      <select id="system" value={system} onChange={(e) => setSystem(e.target.value as 'indian' | 'international')} className={`mt-1.5 ${box}`}>
        <option value="indian">Indian (lakh, crore)</option>
        <option value="international">International (million, billion)</option>
      </select>

      <label className="mt-3 flex items-center gap-2 text-[12.5px] text-mut">
        <input type="checkbox" checked={rupees} onChange={(e) => setRupees(e.target.checked)} />
        Add rupee and paise words (for invoices and cheques)
      </label>

      <p className={`${label} mt-3`}>In words</p>
      <p className={`mt-1.5 ${outCls}`}>{words || '—'}</p>
      {words ? (
        <button
          type="button"
          className={`mt-2 ${btn2}`}
          onClick={() => {
            void navigator.clipboard.writeText(words).catch(() => {});
          }}
        >
          Copy words
        </button>
      ) : null}
    </div>
  );
}
