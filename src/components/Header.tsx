import { useEffect, useMemo, useRef, useState } from 'react';
import { FiMenu, FiSearch } from 'react-icons/fi';
import { NAV, RouteId } from '../nav';
import { TOPICS } from '../data/textbook';
import { writeLS } from '../lib/storage';

export default function Header({ route, onMenu }: { route: RouteId; onMenu: () => void }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const current = NAV.find((n) => n.id === route)!;

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const out: { topicId: string; label: string; hint: string }[] = [];
    for (const t of TOPICS) {
      if (t.title.toLowerCase().includes(s)) out.push({ topicId: t.id, label: `§${t.num}. ${t.title}`, hint: `${t.pages[0]}–${t.pages[1]} б.` });
      for (const d of t.definitions) if (d.term.toLowerCase().includes(s)) out.push({ topicId: t.id, label: d.term, hint: `термин · §${t.num}` });
      for (const k of t.keywords) if (k.toLowerCase().includes(s) && !t.definitions.some((d) => d.term.toLowerCase() === k)) out.push({ topicId: t.id, label: k, hint: `тірек сөз · §${t.num}` });
    }
    return out.slice(0, 12);
  }, [q]);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const pick = (topicId: string) => {
    writeLS('ctx-topic', topicId);
    setQ(''); setOpen(false);
    location.hash = 'textbook';
  };

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur md:px-6">
      <button className="grid h-10 w-10 place-items-center rounded-xl border border-slate-300 lg:hidden" onClick={onMenu} aria-label="Мәзірді ашу"><FiMenu /></button>
      <div className="hidden min-w-0 sm:block">
        <div className="text-xs text-slate-500">QŪQYQLAB TEACHER</div>
        <div className="truncate font-semibold text-navy-900">{current.label}</div>
      </div>
      <div ref={box} className="relative ml-auto w-full max-w-md">
        <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className="input !rounded-full !pl-9"
          placeholder="Тақырып не термин іздеу…"
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) pick(results[0].topicId); }}
          aria-label="Оқулық бойынша іздеу"
        />
        {open && q.trim().length >= 2 && (
          <div className="card absolute left-0 right-0 top-12 z-30 max-h-80 overflow-auto p-1">
            {results.length === 0 ? (
              <div className="px-3 py-3 text-sm text-slate-500">Оқулықта «{q}» бойынша нәтиже табылмады.</div>
            ) : results.map((r, i) => (
              <button key={i} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-navy-50" onClick={() => pick(r.topicId)}>
                <span className="font-medium text-navy-900">{r.label}</span>
                <span className="shrink-0 text-xs text-slate-500">{r.hint}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
