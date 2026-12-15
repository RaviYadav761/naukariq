'use client';

import { useMemo, useState } from 'react';

const MODES: [string, string][] = [
  ['cbse', 'CBSE 9.5 rule (CGPA × 9.5)'],
  ['ten', 'CGPA × 10'],
  ['minus', '(CGPA − 0.75) × 10'],
  ['own', 'Apna multiplier'],
];

export default function CgpaHindiCalc() {
  const [cgpa, setCgpa] = useState('8.4');
  const [mode, setMode] = useState('cbse');
  const [mult, setMult] = useState('9.5');
  const [marks, setMarks] = useState('');
  const [total, setTotal] = useState('');

  const value = useMemo(() => {
    const c = parseFloat(cgpa);
    return Number.isFinite(c) && c >= 0 ? c : null;
  }, [cgpa]);

  const pct = useMemo(() => {
    if (value === null) return null;
    if (mode === 'cbse') return value * 9.5;
    if (mode === 'ten') return value * 10;
    if (mode === 'minus') return Math.max(0, (value - 0.75) * 10);
    const m = parseFloat(mult);
    return Number.isFinite(m) ? value * m : null;
  }, [value, mode, mult]);

  const all = value === null ? null : [value * 9.5, value * 10, Math.max(0, (value - 0.75) * 10)];
  const marksPct = useMemo(() => {
    const a = parseFloat(marks);
    const b = parseFloat(total);
    return Number.isFinite(a) && Number.isFinite(b) && b > 0 ? (a / b) * 100 : null;
  }, [marks, total]);

  const fmt = (n: number | null) => (n === null ? '—' : `${Math.round(n * 10) / 10}%`);

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <div className="rounded-[18px] border border-line bg-surf p-4 sm:p-5">
        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-dim" htmlFor="cgpa">
          CGPA daaliye
        </label>
        <input
          id="cgpa"
          inputMode="decimal"
          value={cgpa}
          onChange={(e) => setCgpa(e.target.value)}
          className="mt-2 w-full rounded-[12px] border border-line bg-surf2 px-3 py-2.5 text-[16px] tabular-nums text-txt outline-none focus-visible:ring-2 focus-visible:ring-accent"
          placeholder="8.4"
        />
        <label className="mt-4 block text-[11px] font-semibold uppercase tracking-[0.12em] text-dim" htmlFor="formula">
          Formula
        </label>
        <select
          id="formula"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          className="mt-2 w-full rounded-[12px] border border-line bg-surf2 px-3 py-2.5 text-[14px] text-txt outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {MODES.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        {mode === 'own' ? (
          <>
            <label className="mt-4 block text-[11px] font-semibold uppercase tracking-[0.12em] text-dim" htmlFor="mult">
              Multiplier
            </label>
            <input
              id="mult"
              inputMode="decimal"
              value={mult}
              onChange={(e) => setMult(e.target.value)}
              className="mt-2 w-full rounded-[12px] border border-line bg-surf2 px-3 py-2.5 text-[16px] tabular-nums text-txt outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
          </>
        ) : null}
        <div className="mt-4 rounded-[12px] bg-chip px-3 py-3">
          <p className="text-[11px] uppercase tracking-[0.12em] text-dim">Percentage</p>
          <p className="num text-[26px] font-semibold text-txt" aria-live="polite">{fmt(pct)}</p>
        </div>
      </div>

      <div className="rounded-[18px] border border-line bg-surf p-4 sm:p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-dim">Teeno formula se</p>
        <table className="mt-3 w-full text-[13px]">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-[0.1em] text-dim">
              <th className="pb-2 font-medium">Formula</th>
              <th className="pb-2 text-right font-medium">Percentage</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {[
              ['CBSE 9.5 rule', all ? all[0] : null],
              ['CGPA × 10', all ? all[1] : null],
              ['(CGPA − 0.75) × 10', all ? all[2] : null],
            ].map(([label, v]) => (
              <tr key={String(label)} className="border-t border-line">
                <td className="py-2 text-mut">{label as string}</td>
                <td className="py-2 text-right font-semibold text-txt">{fmt(v as number | null)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-dim">Marks ka percentage</p>
        <div className="mt-2 flex gap-2">
          <input
            inputMode="numeric"
            value={marks}
            onChange={(e) => setMarks(e.target.value)}
            placeholder="Mile marks"
            aria-label="Mile marks"
            className="w-full rounded-[12px] border border-line bg-surf2 px-3 py-2 text-[14px] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          <input
            inputMode="numeric"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            placeholder="Total"
            aria-label="Total marks"
            className="w-full rounded-[12px] border border-line bg-surf2 px-3 py-2 text-[14px] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
        </div>
        <p className="mt-2 text-[13px] text-mut" aria-live="polite">
          <span className="num font-semibold text-txt">{fmt(marksPct)}</span>
        </p>
      </div>
    </div>
  );
}
