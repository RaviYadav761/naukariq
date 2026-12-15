'use client';

import { useEffect, useMemo, useState } from 'react';

type Note = { id: string; title: string; body: string; updated: number };

const KEY = 'nq:notes';

function load(): Note[] {
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((n) => n && typeof n.body === 'string') : [];
  } catch {
    return [];
  }
}

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [active, setActive] = useState<string>('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const n = load().sort((a, b) => b.updated - a.updated);
    setNotes(n);
    setActive(n[0]?.id || '');
    setReady(true);
  }, []);

  const save = (next: Note[]) => {
    setNotes(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next.slice(0, 200)));
    } catch {
      /* storage full: keep it in memory for this session */
    }
  };

  const current = notes.find((n) => n.id === active);

  const create = () => {
    const n: Note = { id: `n${Date.now()}`, title: 'Untitled note', body: '', updated: Date.now() };
    save([n, ...notes]);
    setActive(n.id);
  };

  const update = (patch: Partial<Note>) => {
    if (!current) return;
    save(notes.map((n) => (n.id === current.id ? { ...n, ...patch, updated: Date.now() } : n)));
  };

  const remove = (id: string) => {
    const next = notes.filter((n) => n.id !== id);
    save(next);
    if (active === id) setActive(next[0]?.id || '');
  };

  const download = (kind: 'txt' | 'md') => {
    if (!current) return;
    const head = kind === 'md' ? `# ${current.title}\n\n` : `${current.title}\n\n`;
    const blob = new Blob([head + current.body], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(current.title || 'note').replace(/[^\w-]+/g, '-').toLowerCase()}.${kind}`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const words = useMemo(() => (current?.body.trim() ? current.body.trim().split(/\s+/).length : 0), [current?.body]);

  if (!ready) return <p className="mt-4 text-[12.5px] text-dim">Loading notes…</p>;

  return (
    <div className="mt-4 grid gap-3 lg:grid-cols-[260px_1fr]">
      <div className="rounded-[16px] border border-line bg-surf p-3">
        <button
          type="button"
          onClick={create}
          className="min-h-[44px] w-full rounded-full bg-ink px-4 text-[12.5px] font-semibold text-onink"
        >
          New note
        </button>
        <ul className="mt-3 space-y-1">
          {notes.length === 0 ? <li className="px-1 py-2 text-[12px] text-dim">Koi note nahi. New note dabaiye.</li> : null}
          {notes.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => setActive(n.id)}
                aria-current={n.id === active ? 'true' : undefined}
                className={`w-full truncate rounded-[10px] px-2 py-2 text-left text-[12.5px] ${
                  n.id === active ? 'bg-chip font-semibold text-txt' : 'text-mut hover:bg-surf2 hover:text-txt'
                }`}
              >
                {n.title || 'Untitled note'}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-[16px] border border-line bg-surf p-3">
        {current ? (
          <>
            <input
              value={current.title}
              onChange={(e) => update({ title: e.target.value })}
              aria-label="Note title"
              className="w-full rounded-[10px] border border-line bg-surf2 px-3 py-2 text-[14px] font-semibold text-txt outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
            <textarea
              value={current.body}
              onChange={(e) => update({ body: e.target.value })}
              rows={14}
              aria-label="Note body"
              placeholder="Yahan likhiye…"
              className="mt-2 w-full resize-y rounded-[10px] border border-line bg-surf2 px-3 py-2.5 text-[14px] leading-relaxed text-txt outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11.5px] text-dim">
              <span>{words} words</span>
              <span aria-hidden>·</span>
              <span>Saved in this browser as you type</span>
              <span className="ml-auto flex gap-2">
                <button type="button" onClick={() => download('txt')} className="rounded-full border border-line px-3 py-1.5 text-mut hover:border-line2 hover:text-txt">
                  Download .txt
                </button>
                <button type="button" onClick={() => download('md')} className="rounded-full border border-line px-3 py-1.5 text-mut hover:border-line2 hover:text-txt">
                  Download .md
                </button>
                <button type="button" onClick={() => remove(current.id)} className="rounded-full border border-line px-3 py-1.5 text-mut hover:border-line2 hover:text-txt">
                  Delete
                </button>
              </span>
            </div>
          </>
        ) : (
          <p className="px-1 py-6 text-[13px] text-mut">Left me New note dabaiye. Notes isi browser me save hote hain.</p>
        )}
      </div>
    </div>
  );
}
