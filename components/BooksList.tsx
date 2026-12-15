'use client';

import { useMemo, useState } from 'react';

export type Book = { id: number; title: string; author: string; category: string; read: string; pdf?: string; txt: string; downloads: number };

export default function BooksList({ books }: { books: Book[] }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const cats = useMemo(() => ['All', ...Array.from(new Set(books.map((b) => b.category).filter(Boolean))).sort()], [books]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return books.filter((b) => {
      if (cat !== 'All' && b.category !== cat) return false;
      if (!needle) return true;
      return b.title.toLowerCase().includes(needle) || b.author.toLowerCase().includes(needle);
    });
  }, [books, q, cat]);

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by title or author…"
          className="w-full rounded-lg border border-line bg-surf px-3 py-2 text-[13.5px] text-txt outline-none focus:border-ink"
        />
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-lg border border-line bg-surf px-3 py-2 text-[13px] text-txt outline-none focus:border-ink">
          {cats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <p className="mt-2 text-[11.5px] text-dim">{shown.length} books{cat !== 'All' ? ` in ${cat}` : ''}{q ? ` matching "${q}"` : ''}</p>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {shown.map((b) => (
          <div key={b.id} className="flex min-w-0 flex-col gap-1 rounded-xl border border-line bg-surf p-3 shadow-[0_1px_2px_rgba(20,20,20,0.04)]">
            <span className="truncate text-[13px] font-semibold text-txt">{b.title}</span>
            <span className="truncate text-[11.5px] text-dim">{b.category ? `${b.author} · ${b.category}` : b.author}</span>
            <span className="mt-1 flex flex-wrap gap-2 text-[11.5px]">
              {b.read ? <a href={b.read} target="_blank" rel="noopener" className="rounded-full bg-ink px-3 py-1 font-semibold text-onink">Read</a> : null}
              {b.pdf ? <a href={b.pdf} target="_blank" rel="noopener" className="rounded-full border border-line px-3 py-1 font-medium text-mut">PDF</a> : null}
              {b.txt ? <a href={b.txt} target="_blank" rel="noopener" className="rounded-full border border-line px-3 py-1 font-medium text-mut">Plain text</a> : null}
            </span>
          </div>
        ))}
      </div>
      {!shown.length ? <p className="mt-4 text-[12.5px] text-dim">Kuch nahi mila. Doosra shabd try kariye.</p> : null}
    </div>
  );
}
