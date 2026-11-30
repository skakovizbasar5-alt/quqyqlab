import { useState } from 'react';
import { FiCopy, FiDownload, FiExternalLink, FiSearch, FiUpload } from 'react-icons/fi';
import { LuFolderHeart } from 'react-icons/lu';
import { topicById } from '../data/textbook';
import { MATERIAL_LABELS, MATERIAL_ROUTES, Material, MaterialType, fmtDate, readLS, requestOpen, useMaterials, useStored, writeLS } from '../lib/storage';
import { saveFile, toast } from '../lib/platform';
import { go } from '../nav';
import { ConfirmButton, EmptyState, PageHeader } from './ui';

export default function SavedMaterials() {
  const { items, remove, duplicate, setItems } = useMaterials();
  const [favs, setFavs] = useStored<string[]>('favorites', []);
  const [notes] = useStored<Record<string, string>>('topic-notes', {});
  const [filter, setFilter] = useState<MaterialType | 'all'>('all');
  const [q, setQ] = useState('');
  const list = items.filter((m) => (filter === 'all' || m.type === filter) && (!q.trim() || m.title.toLowerCase().includes(q.trim().toLowerCase())));
  const open = (m: Material) => { requestOpen(m); go(MATERIAL_ROUTES[m.type] as any); };

  const backup = () => {
    const keys = ['materials', 'favorites', 'topic-notes', 'ubt-bank', 'ubt-results'];
    const data = Object.fromEntries(keys.map((k) => [k, readLS(k, null)]));
    saveFile(`quqyq-ai-backup-${new Date().toISOString().slice(0, 10)}.json`, new Blob([JSON.stringify({ app: 'Quqyq.AI', version: 1, data }, null, 2)], { type: 'application/json' }));
  };
  const restore = async (f?: File) => {
    if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!['Quqyq.AI', 'QUQYQLAB TEACHER'].includes(j.app) || !j.data) throw new Error('Файл форматы сәйкес емес');
      const incoming: Material[] = j.data.materials ?? [];
      setItems([...incoming, ...items.filter((m) => !incoming.some((x) => x.id === m.id))]);
      for (const k of ['favorites', 'topic-notes', 'ubt-bank', 'ubt-results']) if (j.data[k] != null) writeLS(k, j.data[k]);
      toast(`${incoming.length} материал қалпына келтірілді`);
    } catch (e: any) { toast('Файлды оқу мүмкін болмады: ' + e.message, 'error'); }
  };

  return (
    <div>
      <PageHeader icon={<LuFolderHeart />} title="Сақталған материалдар" subtitle="Барлық ҚМЖ, тапсырмалар мен ҰБТ тесттері осы браузерде сақталады. Басқа құрылғыға көшіру үшін сақтық көшірме жасаңыз."
        actions={<>
          <button className="btn-ghost" onClick={backup}><FiDownload /> Сақтық көшірме (JSON)</button>
          <label className="btn-ghost"><FiUpload /> Қалпына келтіру<input type="file" accept="application/json,.json" className="hidden" onChange={(e) => { restore(e.target.files?.[0]); e.target.value = ''; }} /></label>
        </>} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(['all', 'lesson', 'task', 'test', 'ai'] as const).map((t) => {
          const n = t === 'all' ? items.length : items.filter((m) => m.type === t).length;
          return <button key={t} onClick={() => setFilter(t)} className={`chip !px-3 !py-2 !text-sm ${filter === t ? 'bg-navy-900 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-navy-600'}`}>{t === 'all' ? 'Барлығы' : MATERIAL_LABELS[t]} <span className="opacity-70">{n}</span></button>;
        })}
        <div className="relative ml-auto w-full max-w-xs">
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input !pl-9" placeholder="Атауы бойынша іздеу" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<LuFolderHeart />} title={items.length ? 'Сүзгіге сай материал жоқ' : 'Сақталған материал әзірге жоқ'} text="Кез келген бөлімде «Сақтау» батырмасын басқанда, материал осында пайда болады." action={<button className="btn-primary" onClick={() => go('lesson')}>Сабақ жоспарын құру</button>} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((m) => {
            const t = topicById(m.topicId);
            return (
              <div key={m.id} className="card flex flex-col p-4">
                <div className="flex items-center justify-between gap-2"><span className="tag-book">{MATERIAL_LABELS[m.type]}</span><span className="text-xs text-slate-500">{fmtDate(m.updatedAt)}</span></div>
                <h3 className="mt-2 font-serif text-[17px] font-bold leading-snug">{m.title}</h3>
                {t && <p className="mt-1 text-sm text-slate-500">§{t.num}. {t.title}</p>}
                <div className="mt-4 flex flex-wrap gap-2 pt-1">
                  <button className="btn-primary" onClick={() => open(m)}><FiExternalLink /> Ашу</button>
                  <button className="btn-ghost" onClick={() => { duplicate(m.id); toast('Көшірме жасалды'); }}><FiCopy /></button>
                  <ConfirmButton onConfirm={() => { remove(m.id); toast('Материал өшірілді', 'info'); }}>Өшіру</ConfirmButton>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-xl font-bold">Таңдаулы тақырыптар</h2>
          {favs.length === 0 ? <p className="card p-4 text-sm text-slate-600">Оқулық навигаторында «Таңдаулыға» батырмасын басыңыз.</p> : (
            <ul className="card divide-y divide-slate-100">
              {favs.map((id) => topicById(id)).filter(Boolean).map((t) => (
                <li key={t!.id} className="flex items-center gap-2 px-4 py-2.5">
                  <button className="flex-1 text-left font-medium text-navy-900 hover:underline" onClick={() => { writeLS('ctx-topic', t!.id); go('textbook'); }}>§{t!.num}. {t!.title}</button>
                  <span className="text-xs text-slate-500">{t!.pages[0]}–{t!.pages[1]} б.</span>
                  <button className="text-xs text-red-600 hover:underline" onClick={() => setFavs(favs.filter((x) => x !== t!.id))}>алу</button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="mb-3 text-xl font-bold">Мұғалім ескертпелері</h2>
          {Object.entries(notes).filter(([, v]) => v.trim()).length === 0 ? <p className="card p-4 text-sm text-slate-600">Тақырып парақшасындағы «Мұғалім ескертпесі» осында жиналады.</p> : (
            <div className="space-y-2">
              {Object.entries(notes).filter(([, v]) => v.trim()).map(([id, v]) => {
                const t = topicById(id);
                return t ? (
                  <button key={id} className="card block w-full p-4 text-left hover:border-gold-400" onClick={() => { writeLS('ctx-topic', id); go('textbook'); }}>
                    <div className="text-sm font-semibold text-navy-900">§{t.num}. {t.title}</div>
                    <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-slate-600">{v}</p>
                  </button>
                ) : null;
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
