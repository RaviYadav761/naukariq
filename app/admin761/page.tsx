'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import TrafficDashboard, { type Traffic } from '@/components/TrafficDashboard';
import {
  GH_DEFAULTS, commitEntries, newId, readFile, readJson, removeEntry, slugFor, upsertEntry, verifyToken, writeFile,
  type GhError, type ManualEntry,
} from '@/lib/github';

type SiteConfig = {
  title?: string;
  tagline?: string;
  meta_description?: string;
  social?: { x?: string; github?: string; linkedin?: string; producthunt?: string };
};

const LS = { token: 'nq_token', repo: 'nq_repo', branch: 'nq_branch', path: 'nq_path', recent: 'nq_recent' };
const CATS: [string, string][] = [
  ['ai', 'AI'], ['design', 'Design'], ['dev', 'Dev tools'], ['video', 'Video'],
  ['productivity', 'Productivity'], ['security', 'Security'], ['other', 'Other'],
];
const PRICING: [string, string][] = [['free', 'Free'], ['paid', 'Paid'], ['freemium', 'Freemium'], ['unknown', 'Not stated']];
const NAV: [string, string][] = [
  ['dashboard', 'Dashboard'], ['traffic', 'Traffic'], ['add', 'Add Launch'], ['all', 'All Launches'], ['pending', 'Pending'], ['settings', 'Settings'],
];

type View = 'dashboard' | 'traffic' | 'add' | 'all' | 'pending' | 'settings';

function Icon({ name, className = 'h-[18px] w-[18px]' }: { name: string; className?: string }) {
  const paths: Record<string, React.ReactNode> = {
    dashboard: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></>,
    add: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
    all: <><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h10" /></>,
    pending: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    traffic: <><path d="M4 19V5" /><path d="M4 19h16" /><path d="m7 15 4-5 3 3 5-7" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 4.6 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 11.5 4a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 19.4 11a2 2 0 1 1 0 4Z" /></>,
    menu: <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>,
    close: <><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    trash: <><path d="M4 7h16" /><path d="M9 7V5h6v2" /><path d="M6 7l1 13h10l1-13" /></>,
    edit: <><path d="M4 20h4l10-10-4-4L4 16v4Z" /><path d="m14 6 4 4" /></>,
    check: <><path d="m5 13 4 4L19 7" /></>,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {paths[name] || null}
    </svg>
  );
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

const emptyForm = (): ManualEntry => ({
  id: '', name: '', url: '', date: todayISO(), category: 'ai', pricing: 'free', source: 'NaukriQ', desc: '', score: 0, metric: 'Editor entry',
});

export default function AdminPage() {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState('');
  const [repo, setRepo] = useState(GH_DEFAULTS.repo);
  const [branch, setBranch] = useState(GH_DEFAULTS.branch);
  const [path, setPath] = useState(GH_DEFAULTS.path);
  const [setupMsg, setSetupMsg] = useState<{ text: string; kind: 'err' | 'ok' | 'info' } | null>(null);
  const [connected, setConnected] = useState(false);
  const [entries, setEntries] = useState<ManualEntry[]>([]);
  const [recent, setRecent] = useState<Record<string, number>>({});
  const [view, setView] = useState<View>('traffic');
  const [showToken, setShowToken] = useState(false);
  const pendingRef = useRef<null | (() => void)>(null);
  const [form, setForm] = useState<ManualEntry>(emptyForm());
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; kind: 'err' | 'ok' | 'info' } | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [traffic, setTraffic] = useState<Traffic | null | undefined>(undefined);
  const [trafficError, setTrafficError] = useState<string | null>(null);
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [configMsg, setConfigMsg] = useState<{ text: string; kind: 'err' | 'ok' | 'info' } | null>(null);
  const [confirmEntry, setConfirmEntry] = useState<ManualEntry | null>(null);

  const cfg = { token, repo, branch, path };

  useEffect(() => {
    const saved = {
      token: localStorage.getItem(LS.token) || '',
      repo: localStorage.getItem(LS.repo) || GH_DEFAULTS.repo,
      branch: localStorage.getItem(LS.branch) || GH_DEFAULTS.branch,
      path: localStorage.getItem(LS.path) || GH_DEFAULTS.path,
    };
    const hash = typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '';
    if (hash && NAV.some(([k]) => k === hash)) setView(hash as View);
    try {
      setRecent(JSON.parse(localStorage.getItem(LS.recent) || '{}'));
    } catch {
      setRecent({});
    }
    setRepo(saved.repo);
    setBranch(saved.branch);
    setPath(saved.path);
    if (saved.token) {
      setToken(saved.token);
      verifyToken({ token: saved.token, repo: saved.repo })
        .then((info) => {
          if (info.canWrite) setConnected(true);
          else setSetupMsg({ text: 'The saved token has read-only access. Paste a new one with Contents: Read and write.', kind: 'err' });
        })
        .catch((err) => setSetupMsg({ text: err.message, kind: 'err' }));
    }
    setReady(true);
  }, []);

  const load = async (opts = cfg) => {
    setBusy(true);
    try {
      const { data } = await readFile(opts);
      setEntries(data.entries || []);
      setNote(null);
    } catch (err) {
      const e = err as GhError;
      if (e.status === 401 || e.status === 403) setConnected(false);
      setNote({ text: e.message, kind: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const loadConfig = async (opts = cfg) => {
    try {
      const { json } = await readJson<SiteConfig>({ ...opts, path: 'site/config.json' });
      setConfig(json || {});
    } catch {
      setConfig({});
    }
  };

  const saveConfig = async () => {
    if (!config) return;
    if (!token.trim()) {
      pendingRef.current = () => { void saveConfig(); };
      setShowToken(true);
      setConfigMsg({ text: 'Saving settings needs the GitHub token. Paste it in the box below.', kind: 'err' });
      return;
    }
    setBusy(true);
    setConfigMsg({ text: 'Saving site settings…', kind: 'info' });
    try {
      const { sha } = await readJson({ ...cfg, path: 'site/config.json' });
      await writeFile({
        ...cfg,
        path: 'site/config.json',
        data: {
          title: config.title || '',
          tagline: config.tagline || '',
          meta_description: config.meta_description || '',
          social: config.social || {},
        },
        sha,
        message: 'Site settings: update title, tagline, meta and social links',
      });
      setConfigMsg({ text: 'Saved. The site picks it up on the next build.', kind: 'ok' });
    } catch (err) {
      setConfigMsg({ text: (err as Error).message, kind: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const loadTraffic = async (opts = cfg) => {
    try {
      const { json } = await readJson<Traffic>({ ...opts, path: 'site/traffic.json' });
      setTraffic(json);
      setTrafficError(null);
    } catch (err) {
      setTraffic(null);
      setTrafficError((err as Error).message);
    }
  };

  // Read views load with no token: the repo is public, so GitHub answers anonymous reads.
  useEffect(() => {
    if (!ready) return;
    load();
    loadTraffic();
    loadConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, connected, repo, branch, path]);

  const connect = async () => {
    if (!token.trim()) {
      setSetupMsg({ text: 'Paste the GitHub token first.', kind: 'err' });
      return;
    }
    setSetupMsg({ text: 'Checking the token with GitHub…', kind: 'info' });
    try {
      const info = await verifyToken({ token: token.trim(), repo });
      if (!info.canWrite) {
        setSetupMsg({ text: `Connected to ${info.fullName}, but the token is read-only. Give it Contents: Read and write.`, kind: 'err' });
        return;
      }
      localStorage.setItem(LS.token, token.trim());
      localStorage.setItem(LS.repo, repo);
      localStorage.setItem(LS.branch, branch);
      localStorage.setItem(LS.path, path);
      setSetupMsg(null);
      setConnected(true);
      const retry = pendingRef.current;
      pendingRef.current = null;
      if (retry) setTimeout(retry, 0);
    } catch (err) {
      setSetupMsg({ text: (err as Error).message, kind: 'err' });
    }
  };

  const forget = () => {
    Object.values(LS).forEach((k) => localStorage.removeItem(k));
    setToken('');
    setEntries([]);
    setConnected(false);
    setSetupMsg({ text: 'Token removed from this browser.', kind: 'ok' });
  };

  const remember = (entry: ManualEntry) => {
    const next = { ...recent, [entry.id]: Date.now() };
    setRecent(next);
    localStorage.setItem(LS.recent, JSON.stringify(next));
  };

  const startNew = () => {
    setForm(emptyForm());
    setEditing(false);
    setView('add');
    setDrawer(false);
  };

  const startEdit = (e: ManualEntry) => {
    setForm({ ...emptyForm(), ...e });
    setEditing(true);
    setView('add');
    setDrawer(false);
  };

  const publish = async () => {
    if (!token.trim()) {
      pendingRef.current = () => { void publish(); };
      setShowToken(true);
      setNote({ text: 'Publishing needs the GitHub token. Paste it in the box below - it stays in this browser.', kind: 'err' });
      return;
    }
    if (!form.name.trim()) return setNote({ text: 'Title is required.', kind: 'err' });
    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(form.url.trim())) return setNote({ text: 'URL should start with https:// and include a domain.', kind: 'err' });
    const entry: ManualEntry = { ...form, id: form.id || newId(), name: form.name.trim(), url: form.url.trim() };
    setBusy(true);
    setNote({ text: editing ? 'Saving the change…' : 'Publishing…', kind: 'info' });
    try {
      await commitEntries({
        ...cfg,
        mutate: (list) => upsertEntry(list, entry),
        message: `${editing ? 'Edit' : 'Add'} launch: ${entry.name}`,
      });
      setEntries((list) => upsertEntry(list, entry));
      remember(entry);
      setForm(emptyForm());
      setEditing(false);
      setView('dashboard');
      setNote({ text: `Published. naukriq.me rebuilds in about a minute, then /site/${slugFor(entry.name)}/ is live.`, kind: 'ok' });
    } catch (err) {
      const e = err as GhError;
      if (e.status === 401 || e.status === 403) setConnected(false);
      setNote({ text: e.message, kind: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const remove = (entry: ManualEntry) => setConfirmEntry(entry);

  const doRemove = async (entry: ManualEntry) => {
    setConfirmEntry(null);
    if (!token.trim()) {
      pendingRef.current = () => { void doRemove(entry); };
      setShowToken(true);
      setNote({ text: 'Deleting needs the GitHub token. Paste it in the box below, then delete again.', kind: 'err' });
      return;
    }
    setBusy(true);
    setNote({ text: 'Deleting…', kind: 'info' });
    try {
      await commitEntries({ ...cfg, mutate: (list) => removeEntry(list, entry.id), message: `Delete launch: ${entry.name}` });
      setEntries((list) => removeEntry(list, entry.id));
      setForm(emptyForm());
      setEditing(false);
      setNote({ text: 'Deleted. The site updates on the next build.', kind: 'ok' });
    } catch (err) {
      const e = err as GhError;
      if (e.status === 401 || e.status === 403) setConnected(false);
      setNote({ text: e.message, kind: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const stats = useMemo(() => {
    const weekAgo = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
    const pending = entries.filter((e) => recent[e.id] && Date.now() - recent[e.id] < 30 * 60 * 1000);
    return [
      { label: 'Published here', value: String(entries.length), hint: 'entries in site/manual.json' },
      { label: 'This week', value: String(entries.filter((e) => (e.date || '') >= weekAgo).length), hint: 'added in the last 7 days' },
      { label: 'Pending', value: String(pending.length), hint: 'published, waiting for the build' },
    ];
  }, [entries, recent]);

  const pendingList = entries.filter((e) => recent[e.id] && Date.now() - recent[e.id] < 30 * 60 * 1000);
  const shown = view === 'pending' ? pendingList : [...entries].reverse();

  if (!ready) return <div className="p-10 text-sm text-dim">Loading…</div>;

  const TokenPanel = (
    <div className="mt-4 rounded-[24px] border border-line bg-surf p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[14px] font-semibold">GitHub token</h2>
        <span className={`rounded-full px-3 py-1 text-[11px] ${connected ? 'bg-okbg text-okfg' : 'bg-chip text-dim'}`}>
          {connected ? 'Saved in this browser' : 'Not added - read only'}
        </span>
      </div>
      <p className="mt-1.5 text-[12px] leading-relaxed text-dim">
        Dashboard, Traffic, All Launches aur Pending bina token khulte hain. Token sirf publish, edit aur delete ke liye chahiye. Ek baar paste karo: is browser me rehta hai aur sirf GitHub ko jaata hai.
      </p>
      <label className="mt-4 block text-[11px] font-medium uppercase tracking-wide text-dim">GitHub token</label>
      <input
        value={token}
        onChange={(e) => setToken(e.target.value)}
        type="password"
        placeholder="github_pat_… or ghp_…"
        spellCheck={false}
        className="mt-1.5 w-full rounded-2xl border border-line bg-surf2 px-4 py-3 text-[14px] outline-none focus:border-ink"
      />
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="block text-[11px] font-medium uppercase tracking-wide text-dim">Repository</label>
          <input value={repo} onChange={(e) => setRepo(e.target.value)} spellCheck={false} className="mt-1.5 w-full rounded-2xl border border-line bg-surf2 px-3 py-2.5 text-[13px] outline-none focus:border-ink" />
        </div>
        <div>
          <label className="block text-[11px] font-medium uppercase tracking-wide text-dim">Branch</label>
          <input value={branch} onChange={(e) => setBranch(e.target.value)} spellCheck={false} className="mt-1.5 w-full rounded-2xl border border-line bg-surf2 px-3 py-2.5 text-[13px] outline-none focus:border-ink" />
        </div>
        <div>
          <label className="block text-[11px] font-medium uppercase tracking-wide text-dim">File in the repo</label>
          <input value={path} onChange={(e) => setPath(e.target.value)} spellCheck={false} className="mt-1.5 w-full rounded-2xl border border-line bg-surf2 px-3 py-2.5 text-[13px] outline-none focus:border-ink" />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={connect} className="rounded-full bg-ink px-5 py-2.5 text-[13px] font-semibold text-onink hover:opacity-90">Save and check</button>
        {connected ? (
          <button onClick={forget} className="rounded-full border border-line px-4 py-2.5 text-[12.5px] text-dim hover:bg-chip">Forget token</button>
        ) : null}
        <button onClick={() => { setShowToken(false); setSetupMsg(null); }} className="rounded-full px-4 py-2.5 text-[12.5px] text-dim hover:text-mut">Close</button>
      </div>
      {setupMsg ? (
        <p className={`mt-3 rounded-2xl px-4 py-3 text-[12.5px] leading-relaxed ${setupMsg.kind === 'err' ? 'bg-errbg text-errfg' : setupMsg.kind === 'ok' ? 'bg-okbg text-okfg' : 'bg-chip text-dim'}`}>
          {setupMsg.text}
        </p>
      ) : null}
      <details className="mt-4 rounded-2xl bg-surf2 px-4 py-3">
        <summary className="cursor-pointer text-[12.5px] font-semibold text-txt">Token kahan se milega</summary>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[12.5px] leading-relaxed text-dim">
          <li>GitHub kholo, apne account me login karo (jo account repo RaviYadav761/naukariq ka owner hai).</li>
          <li>Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.</li>
          <li>Token name: NaukriQ admin. Expiration: 90 days.</li>
          <li>Repository access: Only select repositories → RaviYadav761/naukariq.</li>
          <li>Permissions → Repository permissions → Contents: Read and write. Baaki kuch na do.</li>
          <li>Generate token dabao, token copy karo (ek hi baar dikhta hai), aur upar wale box me paste kar do.</li>
        </ol>
        <p className="mt-2 text-[11.5px] leading-relaxed text-dim">
          Owner account nahi hai to classic token use karo: Personal access tokens → Tokens (classic) → Generate new token → scope me sirf <span className="font-mono">repo</span> tick karo. 403 aaye to matlab token wale account ke paas repo ka write access nahi hai.
        </p>
      </details>
    </div>
  );

  const Sidebar = (
    <aside className="flex h-full w-[250px] shrink-0 flex-col rounded-[28px] border border-line bg-surf p-4">
      <div className="flex items-center gap-2.5 px-1 py-1">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-[14px] font-bold text-onink">N</span>
        <div className="leading-tight">
          <div className="text-[15px] font-semibold">NaukriQ</div>
          <div className="text-[11px] text-dim">admin</div>
        </div>
      </div>
      <nav className="mt-5 space-y-1">
        {NAV.map(([key, label]) => {
          const on = view === key;
          return (
            <button
              key={key}
              onClick={() => { setView(key as View); setDrawer(false); if (key === 'add') { setForm(emptyForm()); setEditing(false); } }}
              className={`flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-left text-[13.5px] transition-colors ${on ? 'bg-ink font-semibold text-onink' : 'text-mut hover:bg-chip'}`}
            >
              <Icon name={key} />
              {label}
              {key === 'pending' && pendingList.length ? (
                <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] ${on ? 'bg-onink/20 text-onink' : 'bg-chip text-dim'}`}>{pendingList.length}</span>
              ) : null}
            </button>
          );
        })}
      </nav>
      <div className="mt-auto space-y-2 pt-4">
        <button onClick={forget} className="w-full rounded-full border border-line px-4 py-2.5 text-[12.5px] text-dim hover:bg-chip">
          Forget token
        </button>
        <div className="flex items-center gap-2 rounded-2xl bg-surf2 px-3 py-2">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-[11px] font-bold text-onink">D</span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[12px] font-medium">Deepanshu</div>
            <div className="truncate text-[10.5px] text-dim">{repo.split('/')[1]}</div>
          </div>
        </div>
      </div>
    </aside>
  );

  const field = 'mt-1.5 w-full rounded-2xl border border-line bg-surf2 px-4 py-2.5 text-[13.5px] outline-none focus:border-ink';
  const labelCls = 'block text-[11px] font-medium uppercase tracking-wide text-dim';

  const DetailPanel = (
    <div className="rounded-[28px] border border-line bg-surf p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold">{view === 'add' ? (editing ? 'Edit launch' : 'New launch') : 'Launch detail'}</h2>
        {view === 'add' ? (
          <button onClick={() => { setForm(emptyForm()); setEditing(false); }} className="rounded-full border border-line px-3 py-1 text-[11.5px] text-dim">Clear</button>
        ) : null}
      </div>

      {view !== 'add' ? (
        form.name ? (
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl bg-surf2 p-3">
              <div className="text-[14px] font-semibold leading-snug">{form.name}</div>
              <a href={form.url} target="_blank" rel="noreferrer" className="mt-1 block truncate text-[11.5px] text-dim underline decoration-[#EAE5DC]">{form.url}</a>
            </div>
            {[['Category', CATS.find(([k]) => k === form.category)?.[1] || 'Other'], ['Launched', form.date], ['Pricing', PRICING.find(([k]) => k === form.pricing)?.[1] || 'Not stated'], ['Announced on', form.source || 'NaukriQ'], ['Description', form.desc || '—']].map(([k, v]) => (
              <div key={k} className="flex gap-3 text-[12.5px]">
                <span className="w-[92px] shrink-0 text-dim">{k}</span>
                <span className="min-w-0 flex-1 text-txt">{v}</span>
              </div>
            ))}
            <div className="flex gap-2 pt-1">
              <button onClick={() => startEdit(form)} className="flex-1 rounded-full bg-ink px-4 py-2.5 text-[12.5px] font-semibold text-onink hover:opacity-90">Edit</button>
              <button onClick={() => remove(form)} className="rounded-full bg-errbg px-4 py-2.5 text-[12.5px] font-semibold text-errfg hover:opacity-90">Delete</button>
            </div>
            <p className="text-[11px] leading-relaxed text-dim">Live page: /site/{slugFor(form.name)}/ after the next build.</p>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl bg-surf2 p-5 text-center">
            <p className="text-[12.5px] leading-relaxed text-dim">Select a launch on the left to see it here, or add a new one.</p>
            <button onClick={startNew} className="mt-3 rounded-full bg-ink px-4 py-2.5 text-[12.5px] font-semibold text-onink">Add launch</button>
          </div>
        )
      ) : (
        <div className="mt-4 space-y-3">
          <div>
            <label className={labelCls}>Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={field} placeholder="Name of the website or tool" />
          </div>
          <div>
            <label className={labelCls}>Link</label>
            <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className={field} placeholder="https://example.com" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={field}>
                {CATS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Launch date</label>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={field} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Pricing</label>
              <select value={form.pricing} onChange={(e) => setForm({ ...form, pricing: e.target.value })} className={field}>
                {PRICING.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Announced on</label>
              <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className={field} placeholder="Show HN, X…" />
            </div>
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <textarea value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} rows={3} className={field} placeholder="Two lines on what it does." />
          </div>
          <button onClick={publish} disabled={busy} className="w-full rounded-full bg-ink px-4 py-3 text-[13.5px] font-semibold text-onink hover:opacity-90 disabled:opacity-60">
            {busy ? 'Working…' : editing ? 'Save changes' : 'Publish'}
          </button>
        </div>
      )}

      {note ? (
        <p className={`mt-3 rounded-2xl px-4 py-3 text-[12px] leading-relaxed ${note.kind === 'err' ? 'bg-errbg text-errfg' : note.kind === 'ok' ? 'bg-okbg text-okfg' : 'bg-chip text-dim'}`}>
          {note.text}
        </p>
      ) : null}
    </div>
  );

  return (
    <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col gap-5 p-4 md:flex-row md:p-6">
      <div className="hidden md:block">{Sidebar}</div>

      {drawer ? (
        <div className="fixed inset-0 z-30 flex bg-black/30 md:hidden" onClick={() => setDrawer(false)}>
          <div onClick={(e) => e.stopPropagation()} className="h-full p-3">{Sidebar}</div>
        </div>
      ) : null}

      <main className="min-w-0 flex-1 pb-28 md:pb-0">
        <div className="flex items-center gap-3 md:hidden">
          <button onClick={() => setDrawer(true)} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surf"><Icon name="menu" /></button>
          <div className="text-[15px] font-semibold">NaukriQ admin</div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 md:mt-0">
          <h1 className="text-[24px] font-semibold tracking-tight">{NAV.find(([k]) => k === view)?.[1]}</h1>
          <span className="rounded-full border border-line bg-surf px-3 py-1 text-[11px] text-dim">{repo} · {branch}</span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {stats.map((s) => (
            <div key={s.label} className="min-w-0 rounded-[20px] border border-line bg-surf p-2.5 sm:rounded-[24px] sm:p-4">
              <div className="truncate text-[10px] uppercase tracking-wide text-dim sm:text-[11px]">{s.label}</div>
              <div className="mt-1 text-[20px] font-semibold leading-none sm:text-[26px]">{s.value}</div>
              <div className="mt-1.5 hidden text-[11px] text-dim sm:block">{s.hint}</div>
            </div>
          ))}
        </div>

        {showToken ? TokenPanel : (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-full border border-line bg-surf px-3 py-2">
            <span className={`h-2 w-2 shrink-0 rounded-full ${connected ? 'bg-[#2F6B3F]' : 'bg-[#C4BEB1]'}`} />
            <span className="min-w-0 flex-1 text-[11.5px] leading-snug text-dim">
              {connected
                ? 'Token saved in this browser - publish, edit and delete are enabled.'
                : 'Read-only mode. Dashboard, Traffic, All Launches aur Pending bina token chalte hain.'}
            </span>
            <button onClick={() => setShowToken(true)} className="shrink-0 rounded-full bg-ink px-3 py-1.5 text-[11.5px] font-semibold text-onink hover:opacity-90">
              {connected ? 'Manage token' : 'Add token'}
            </button>
          </div>
        )}

        {view === 'settings' ? (
          <div className="mt-4 space-y-3">
            <div className="rounded-[24px] border border-line bg-surf p-5">
              <h2 className="text-[14px] font-semibold">Site settings</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-dim">
                Saved to <span className="font-medium text-mut">site/config.json</span> and used by the build: page title, meta description and the social links in the footer.
              </p>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wide text-dim">Site title</label>
                  <input value={config?.title ?? ''} onChange={(e) => setConfig({ ...(config || {}), title: e.target.value })} className="mt-1.5 w-full rounded-2xl border border-line bg-surf2 px-4 py-2.5 text-[13.5px] outline-none focus:border-ink" placeholder="NaukriQ: new launches, ranked by launch traction" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wide text-dim">Tagline</label>
                  <input value={config?.tagline ?? ''} onChange={(e) => setConfig({ ...(config || {}), tagline: e.target.value })} className="mt-1.5 w-full rounded-2xl border border-line bg-surf2 px-4 py-2.5 text-[13.5px] outline-none focus:border-ink" placeholder="New launches, ranked by traction." />
                </div>
                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wide text-dim">Meta description</label>
                  <textarea rows={3} value={config?.meta_description ?? ''} onChange={(e) => setConfig({ ...(config || {}), meta_description: e.target.value })} className="mt-1.5 w-full rounded-2xl border border-line bg-surf2 px-4 py-2.5 text-[13.5px] outline-none focus:border-ink" placeholder="One sentence for Google and social cards." />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {(['x', 'github', 'linkedin', 'producthunt'] as const).map((key) => (
                    <div key={key}>
                      <label className="block text-[11px] font-medium uppercase tracking-wide text-dim">{key === 'x' ? 'X / Twitter' : key === 'producthunt' ? 'Product Hunt' : key}</label>
                      <input value={(config?.social && config.social[key]) || ''} onChange={(e) => setConfig({ ...(config || {}), social: { ...(config?.social || {}), [key]: e.target.value } })} className="mt-1.5 w-full rounded-2xl border border-line bg-surf2 px-4 py-2.5 text-[13.5px] outline-none focus:border-ink" placeholder="https://…" />
                    </div>
                  ))}
                </div>
                <button onClick={saveConfig} disabled={busy} className="w-full rounded-full bg-ink px-4 py-3 text-[13.5px] font-semibold text-onink hover:opacity-90 disabled:opacity-60">
                  {busy ? 'Saving…' : 'Save settings'}
                </button>
                {configMsg ? (
                  <p className={`rounded-2xl px-4 py-3 text-[12px] leading-relaxed ${configMsg.kind === 'err' ? 'bg-errbg text-errfg' : configMsg.kind === 'ok' ? 'bg-okbg text-okfg' : 'bg-chip text-dim'}`}>{configMsg.text}</p>
                ) : null}
              </div>
            </div>
            {TokenPanel}
          </div>
        ) : null}

        {view === 'traffic' ? <TrafficDashboard traffic={traffic === undefined ? null : traffic} loading={traffic === undefined} error={trafficError} /> : null}

        <div className={`mt-4 rounded-[28px] border border-line bg-surf p-4 ${view === 'traffic' || view === 'settings' ? 'hidden' : ''}`}>
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[14px] font-semibold">{view === 'pending' ? 'Waiting for the build' : view === 'all' ? 'All launches posted here' : 'Recent launches'}</h2>
            <span className="text-[11px] text-dim">{shown.length} entries</span>
          </div>

          {note && view !== 'add' ? (
            <p className={`mx-1 mt-2 rounded-2xl px-4 py-2.5 text-[12px] ${note.kind === 'err' ? 'bg-errbg text-errfg' : note.kind === 'ok' ? 'bg-okbg text-okfg' : 'bg-chip text-dim'}`}>{note.text}</p>
          ) : null}

          <div className="mt-2 divide-y divide-line">
            {shown.length === 0 ? (
              <p className="px-1 py-6 text-center text-[12.5px] leading-relaxed text-dim">
                {view === 'pending'
                  ? 'Nothing waiting. NaukriQ has no draft state: a published launch goes live on the next build, about a minute.'
                  : 'Nothing posted from here yet. Use Add Launch, or the quick add bar below.'}
              </p>
            ) : (
              shown.slice(0, view === 'dashboard' ? 6 : 200).map((e) => {
                const active = form.id && form.id === e.id;
                return (
                  <button
                    key={e.id || e.url}
                    onClick={() => { setForm({ ...emptyForm(), ...e }); setView(view === 'add' ? 'dashboard' : view); setEditing(false); }}
                    className={`flex w-full items-center gap-3 rounded-2xl px-2 py-3 text-left transition-colors hover:bg-surf2 ${active ? 'bg-surf2' : ''}`}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-chip text-[13px] font-semibold text-dim">{(e.name || '?').charAt(0).toUpperCase()}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{e.name}</span>
                      <span className="mt-0.5 block truncate text-[11.5px] text-dim">{CATS.find(([k]) => k === e.category)?.[1] || 'Other'} · {PRICING.find(([k]) => k === e.pricing)?.[1] || 'Not stated'} · {e.date}</span>
                    </span>
                    <span className="hidden shrink-0 items-center gap-1 rounded-full bg-chip px-2.5 py-1 text-[11px] text-dim sm:flex">
                      <Icon name="edit" className="h-3.5 w-3.5" /> Edit
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {confirmEntry ? (
          <div className="fixed inset-0 z-40 grid place-items-center bg-black/30 p-5">
            <div className="w-full max-w-[420px] rounded-[24px] border border-line bg-surf p-5 shadow-[0_20px_60px_rgba(23,23,23,0.18)]">
              <h2 className="text-[15px] font-semibold text-txt">Delete {confirmEntry.name}?</h2>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-dim">Ye entry site/manual.json se hat jayegi. Agli build ke baad uska page bhi hat jayega.</p>
              <div className="mt-4 flex gap-2">
                <button onClick={() => setConfirmEntry(null)} className="flex-1 rounded-full border border-line px-4 py-2.5 text-[13px] font-medium text-mut hover:bg-surf2">Cancel</button>
                <button onClick={() => doRemove(confirmEntry)} className="flex-1 rounded-full bg-errfg px-4 py-2.5 text-[13px] font-semibold text-white hover:opacity-90">Delete</button>
              </div>
            </div>
          </div>
        ) : null}

        {view === 'traffic' || view === 'settings' || view === 'add' ? null : (
        <form
          onSubmit={(ev) => { ev.preventDefault(); if (form.name.trim() && form.url.trim()) { setEditing(false); publish(); } else { startNew(); } }}
          className="fixed bottom-4 left-4 right-4 z-20 mx-auto flex max-w-[560px] items-center gap-2 rounded-full border border-line bg-surf px-2 py-2 shadow-[0_8px_30px_rgba(23,23,23,0.08)] md:static md:mt-4 md:max-w-none"
        >
          <button type="button" onClick={startNew} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-onink">
            <Icon name="add" />
          </button>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Naya launch add karo…"
            className="min-w-0 flex-1 bg-transparent px-2 text-[13.5px] outline-none placeholder:text-dim"
          />
          <button type="submit" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-onink">
            <Icon name="arrow" />
          </button>
        </form>
        )}
      </main>

      {view === 'traffic' ? null : <div className="hidden w-[360px] shrink-0 lg:block">{DetailPanel}</div>}
      {view === 'traffic' ? null : <div className="mt-4 lg:hidden">{DetailPanel}</div>}
    </div>
  );
}
