import { ReactNode, useEffect, useState } from 'react';
import { FiAlertCircle, FiCheckCircle, FiInfo, FiX, FiDownload } from 'react-icons/fi';
import { CHAPTERS, TOPICS, topicsOf } from '../data/textbook';

export function PageHeader({ title, subtitle, icon, actions }: { title: string; subtitle?: string; icon?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        {icon && <div className="mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy-900 text-xl text-gold-400">{icon}</div>}
        <div className="min-w-0">
          <h1 className="text-2xl md:text-[28px] leading-tight font-bold">{title}</h1>
          {subtitle && <p className="mt-1 max-w-3xl text-slate-600">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2" data-noprint="true">{actions}</div>}
    </div>
  );
}

export function Field({ label, children, hint, className = '' }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={'block ' + className}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Select({ value, onChange, options, placeholder, className = '', id }: {
  value: string | number; onChange: (v: string) => void; options: (string | { value: string | number; label: string })[]; placeholder?: string; className?: string; id?: string;
}) {
  return (
    <select id={id} className={'input ' + className} value={value} onChange={(e) => onChange(e.target.value)}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) =>
        typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>,
      )}
    </select>
  );
}

/** Тарау → тақырып таңдағышы (оқулық құрылымы бойынша) */
export function TopicPicker({ topicId, onChange, compact }: { topicId: string; onChange: (id: string) => void; compact?: boolean }) {
  const current = TOPICS.find((t) => t.id === topicId);
  const [chapterId, setChapterId] = useState(current?.chapterId ?? CHAPTERS[0].id);
  useEffect(() => { if (current) setChapterId(current.chapterId); }, [current]);
  return (
    <div className={compact ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3 md:grid-cols-2'}>
      <Field label="Оқулық тарауы">
        <Select value={chapterId} onChange={(v) => { setChapterId(v); const first = topicsOf(v)[0]; if (first) onChange(first.id); }}
          options={CHAPTERS.map((c, i) => ({ value: c.id, label: `${i + 1}. ${c.title}` }))} />
      </Field>
      <Field label="Сабақ тақырыбы (параграф)">
        <Select value={topicId} onChange={onChange} options={topicsOf(chapterId).map((t) => ({ value: t.id, label: `§${t.num}. ${t.title} (${t.pages[0]}–${t.pages[1]} б.)` }))} />
      </Field>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/50 p-0 sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className={`card animate-fade-up max-h-[92vh] w-full overflow-auto rounded-b-none sm:rounded-2xl ${wide ? 'max-w-4xl' : 'max-w-lg'}`} onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3">
          <h3 className="text-lg font-bold">{title}</h3>
          <button className="grid h-9 w-9 place-items-center rounded-lg hover:bg-slate-100" onClick={onClose} aria-label="Жабу"><FiX /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmButton({ onConfirm, children, className = 'btn-danger', question = 'Шынымен өшіресіз бе?' }: { onConfirm: () => void; children: ReactNode; className?: string; question?: string }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => { if (!ask) return; const t = setTimeout(() => setAsk(false), 4000); return () => clearTimeout(t); }, [ask]);
  return ask ? (
    <span className="inline-flex items-center gap-1">
      <span className="text-xs text-red-700">{question}</span>
      <button className="btn-danger !min-h-[32px] !px-2 !py-1" onClick={() => { setAsk(false); onConfirm(); }}>Иә</button>
      <button className="btn-ghost !min-h-[32px] !px-2 !py-1" onClick={() => setAsk(false)}>Жоқ</button>
    </span>
  ) : (
    <button className={className} onClick={() => setAsk(true)}>{children}</button>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center">
      <div className="mb-3 text-4xl text-navy-600/60">{icon}</div>
      <p className="font-serif text-lg font-bold text-navy-900">{title}</p>
      {text && <p className="mt-1 max-w-md text-sm text-slate-600">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

type ToastItem = { id: number; kind: 'ok' | 'error' | 'info'; text: string };
export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    let n = 0;
    const h = (e: Event) => {
      const d = (e as CustomEvent).detail as Omit<ToastItem, 'id'>;
      const id = ++n + Date.now();
      setItems((p) => [...p.slice(-3), { ...d, id }]);
      setTimeout(() => setItems((p) => p.filter((x) => x.id !== id)), d.kind === 'error' ? 6500 : 3200);
    };
    window.addEventListener('quqyqlab-toast', h);
    return () => window.removeEventListener('quqyqlab-toast', h);
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`pointer-events-auto animate-fade-up flex items-start gap-2 rounded-xl px-4 py-3 text-sm shadow-card ${t.kind === 'error' ? 'bg-red-700 text-white' : t.kind === 'info' ? 'bg-navy-800 text-white' : 'bg-navy-950 text-white'}`}>
          <span className="mt-0.5 text-gold-400">{t.kind === 'error' ? <FiAlertCircle /> : t.kind === 'info' ? <FiInfo /> : <FiCheckCircle />}</span>
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}

export function ExportMenu({ items }: { items: { label: string; onClick: () => Promise<unknown> | void }[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((it) => (
        <button key={it.label} className="btn-ghost" disabled={!!busy} onClick={async () => { setBusy(it.label); try { await it.onClick(); } finally { setBusy(null); } }}>
          <FiDownload /> {busy === it.label ? 'Дайындалуда…' : it.label}
        </button>
      ))}
    </div>
  );
}

export function SourceTag({ book }: { book: boolean }) {
  return book ? <span className="tag-book">Оқулықтан</span> : <span className="tag-extra">Қосымша ұсыныс</span>;
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon?: ReactNode }[] }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl bg-navy-50 p-1">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)}
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition ${value === o.value ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900'}`}>
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}
