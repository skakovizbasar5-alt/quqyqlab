import { useEffect, useMemo, useState } from 'react';
import { FiBookmark, FiChevronDown, FiChevronLeft, FiChevronRight, FiCopy, FiSearch, FiX } from 'react-icons/fi';
import { LuBookOpen, LuBot, LuClipboardList, LuNotebookPen } from 'react-icons/lu';
import { BOOK, CHAPTERS, EXTRA_SECTIONS, TOPICS, Topic, chapterOf, topicById, topicsOf } from '../data/textbook';
import { readLS, useStored, writeLS } from '../lib/storage';
import { copyText, toast } from '../lib/platform';
import { go, RouteId } from '../nav';
import { Modal, PageHeader, Segmented, SourceTag } from './ui';

export const pageSrc = (p: number) => `pages/p-${String(p).padStart(3, '0')}.jpg`;

export default function TextbookNavigator() {
  const [topicId, setTopicId] = useStored<string>('ctx-topic', 'p1');
  const [mode, setMode] = useState<'topics' | 'glossary'>('topics');
  const [q, setQ] = useState('');
  const [openCh, setOpenCh] = useState<Record<string, boolean>>(() => ({ [topicById(topicId)?.chapterId ?? 'state']: true }));
  const [, setRecent] = useStored<string[]>('recent-topics', []);

  // Іздеу жолағынан келген сұраныс
  useEffect(() => {
    const req = readLS<string | null>('nav-topic', null);
    if (req) { writeLS('nav-topic', null); setTopicId(req); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const topic = topicById(topicId) ?? TOPICS[0];
  useEffect(() => {
    setOpenCh((o) => ({ ...o, [topic.chapterId]: true }));
    setRecent((r) => [topic.id, ...r.filter((x) => x !== topic.id)].slice(0, 8));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic.id]);

  const s = q.trim().toLowerCase();
  const match = (t: Topic) => !s || t.title.toLowerCase().includes(s) || t.keywords.some((k) => k.toLowerCase().includes(s)) || t.definitions.some((d) => d.term.toLowerCase().includes(s) || d.text.toLowerCase().includes(s));

  return (
    <div>
      <PageHeader icon={<LuBookOpen />} title="Оқулық навигаторы" subtitle={`${BOOK.authors}. «${BOOK.title}», ${BOOK.grade}-сынып (${BOOK.publisher}). Бет нөмірлері оқулықтың «Мазмұны» бетімен сәйкестендірілген.`}
        actions={<Segmented value={mode} onChange={setMode} options={[{ value: 'topics', label: 'Тақырыптар' }, { value: 'glossary', label: 'Барлық терминдер' }]} />} />
      {mode === 'glossary' ? <Glossary onOpen={(id) => { setTopicId(id); setMode('topics'); }} /> : (
        <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <div className="space-y-3 lg:sticky lg:top-2 lg:self-start">
            <div className="relative">
              <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="input !pl-9" placeholder="Тақырыпты, терминді іздеу" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Тақырып іздеу" />
              {q && <button className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400" onClick={() => setQ('')} aria-label="Тазалау"><FiX /></button>}
            </div>
            <div className="card max-h-[70vh] overflow-y-auto p-2">
              {CHAPTERS.map((c, i) => {
                const list = topicsOf(c.id).filter(match);
                if (s && list.length === 0) return null;
                const open = s ? true : openCh[c.id];
                return (
                  <div key={c.id} className="mb-1">
                    <button className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-navy-50" onClick={() => setOpenCh((o) => ({ ...o, [c.id]: !o[c.id] }))} aria-expanded={open}>
                      <span className="text-[13px] font-bold uppercase tracking-wide text-navy-800">{i + 1}. {c.title}</span>
                      <FiChevronDown className={`transition ${open ? 'rotate-180' : ''}`} />
                    </button>
                    {open && (
                      <ul className="ml-2 border-l-2 border-gold-100 pl-2">
                        {list.map((t) => (
                          <li key={t.id}>
                            <button onClick={() => setTopicId(t.id)} className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm ${t.id === topic.id ? 'bg-navy-900 text-white' : 'text-slate-700 hover:bg-navy-50'}`}>
                              <span><b className={t.id === topic.id ? 'text-gold-400' : 'text-navy-700'}>§{t.num}.</b> {t.title}</span>
                              <span className={`shrink-0 text-xs ${t.id === topic.id ? 'text-navy-100' : 'text-slate-400'}`}>{t.pages[0]}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
              {s && !TOPICS.some(match) && <p className="p-3 text-sm text-slate-500">Сәйкес тақырып табылмады.</p>}
              {!s && (
                <div className="mt-2 border-t border-slate-100 px-3 pt-2 text-xs text-slate-500">
                  {EXTRA_SECTIONS.map((e) => <div key={e.title} className="flex justify-between py-0.5"><span>{e.title}</span><span>{e.page}</span></div>)}
                </div>
              )}
            </div>
          </div>
          <TopicPage topic={topic} onNav={setTopicId} />
        </div>
      )}
    </div>
  );
}

function TopicPage({ topic, onNav }: { topic: Topic; onNav: (id: string) => void }) {
  const [favs, setFavs] = useStored<string[]>('favorites', []);
  const [notes, setNotes] = useStored<Record<string, string>>('topic-notes', {});
  const [draft, setDraft] = useState(notes[topic.id] ?? '');
  const [viewer, setViewer] = useState<number | null>(null);
  useEffect(() => setDraft(notes[topic.id] ?? ''), [topic.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const fav = favs.includes(topic.id);
  const idx = TOPICS.findIndex((t) => t.id === topic.id);
  const pages = useMemo(() => Array.from({ length: topic.pages[1] - topic.pages[0] + 1 }, (_, i) => topic.pages[0] + i), [topic]);
  const send = (route: RouteId) => { writeLS('ctx-topic', topic.id); go(route); };

  const copyAll = () => copyText(
    [`§${topic.num}. ${topic.title} (${topic.pages[0]}–${topic.pages[1]} б.)`, '', ...topic.summary, '', 'Негізгі терминдер:', ...topic.definitions.map((d) => `${d.term} — ${d.text}`)].join('\n'),
  );

  return (
    <article className="min-w-0 space-y-4">
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 bg-gradient-to-r from-navy-50 to-white px-5 py-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gold-600">
            {chapterOf(topic).title}<span className="text-slate-300">•</span><span className="text-slate-500">Оқулық: {topic.pages[0]}–{topic.pages[1]}-беттер</span>
          </div>
          <h2 className="mt-1 text-2xl font-bold md:text-3xl">§{topic.num}. {topic.title}</h2>
          <div className="mt-3 flex flex-wrap gap-2" data-noprint="true">
            <button className={fav ? 'btn-gold' : 'btn-ghost'} onClick={() => { setFavs(fav ? favs.filter((x) => x !== topic.id) : [topic.id, ...favs]); toast(fav ? 'Таңдаулыдан алынды' : 'Таңдаулыға қосылды'); }}>
              <FiBookmark /> {fav ? 'Таңдаулыда' : 'Таңдаулыға'}
            </button>
            <button className="btn-ghost" onClick={copyAll}><FiCopy /> Көшіру</button>
            <button className="btn-soft" onClick={() => send('lesson')}><LuNotebookPen /> Сабақ жоспары</button>
            <button className="btn-soft" onClick={() => send('tasks')}><LuClipboardList /> Тапсырма</button>
            <button className="btn-soft" onClick={() => send('ai')}><LuBot /> AI әдіскер</button>
          </div>
        </div>
        <div className="grid gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_260px]">
          <div>
            <div className="mb-2 flex items-center gap-2"><h3 className="text-lg font-bold">Қысқаша мазмұны</h3><SourceTag book /></div>
            <div className="prose-doc text-[15px] text-slate-700">{topic.summary.map((p, i) => <p key={i}>{p}</p>)}</div>
            <p className="mt-1 text-xs text-slate-500">Мазмұндама оқулық мәтіні бойынша қысқартылып жазылған. Нақты тұжырымды оқулықтың {topic.pages[0]}–{topic.pages[1]}-беттерінен қараңыз.</p>
          </div>
          <div className="space-y-4">
            <div>
              <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">«Бүгінгі сабақта» (оқулық)</h3>
              <ul className="space-y-1.5 text-sm">{topic.objectives.map((o) => <li key={o} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" />{o}</li>)}</ul>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">Тірек сөздер</h3>
              <div className="flex flex-wrap gap-1.5">{topic.keywords.map((k) => <span key={k} className="chip bg-navy-50 text-navy-800 ring-1 ring-navy-100">{k}</span>)}</div>
            </div>
          </div>
        </div>
      </div>

      <section>
        <div className="mb-2 flex items-center gap-2"><h3 className="text-lg font-bold">Негізгі ұғымдар мен анықтамалар</h3><SourceTag book /></div>
        {topic.definitions.length === 0 ? (
          <div className="card p-4 text-sm text-slate-600">Бұл параграфта бөлек «Глоссарий» блогы анықталмады. Оқулықтың {topic.pages[0]}–{topic.pages[1]}-беттерін қараңыз.</div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {topic.definitions.map((d) => (
              <div key={d.term} className="card relative p-4 pl-5">
                <div className="absolute inset-y-3 left-0 w-1 rounded-r bg-gold-500" />
                <div className="flex items-start justify-between gap-2">
                  <div className="font-serif text-[17px] font-bold text-navy-900">{d.term}</div>
                  {d.page && <button className="chip shrink-0 bg-gold-50 text-gold-600 ring-1 ring-gold-100 hover:bg-gold-100" onClick={() => setViewer(d.page!)} title="Оқулық бетін ашу">{d.page}-б.</button>}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{d.text}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">Оқулық беттері ({topic.pages[0]}–{topic.pages[1]})</h3>
          <span className="text-xs text-slate-500">Бетті басып, үлкейтіп қараңыз</span>
        </div>
        <div className="flex snap-x gap-3 overflow-x-auto pb-2">
          {pages.map((p) => (
            <button key={p} onClick={() => setViewer(p)} className="group w-[130px] shrink-0 snap-start text-center">
              <PageImg page={p} className="aspect-[1/1.414] w-full rounded-lg border border-slate-200 object-cover object-top shadow-sm transition group-hover:border-gold-500" />
              <span className="mt-1 block text-xs font-medium text-slate-600">{p}-бет</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h3 className="mb-2 text-lg font-bold">Мұғалім ескертпесі</h3>
        <textarea className="input min-h-[110px]" placeholder="Осы тақырып бойынша өз ойларыңызды, сабақта ескеретін жайттарды жазыңыз…" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button className="btn-primary" onClick={() => { setNotes({ ...notes, [topic.id]: draft }); toast('Ескертпе сақталды'); }}>Сақтау</button>
          {notes[topic.id] && notes[topic.id] !== draft && <span className="text-xs text-gold-600">Сақталмаған өзгерістер бар</span>}
        </div>
      </section>

      <div className="flex justify-between gap-2" data-noprint="true">
        <button className="btn-ghost" disabled={idx === 0} onClick={() => onNav(TOPICS[idx - 1].id)}><FiChevronLeft /> Алдыңғы</button>
        <button className="btn-ghost" disabled={idx === TOPICS.length - 1} onClick={() => onNav(TOPICS[idx + 1].id)}>Келесі <FiChevronRight /></button>
      </div>

      <PageViewer page={viewer} onClose={() => setViewer(null)} onChange={setViewer} />
    </article>
  );
}

export function PageImg({ page, className }: { page: number; className?: string }) {
  const [err, setErr] = useState(false);
  if (err)
    return <div className={className + ' grid place-items-center bg-navy-50 p-2 text-[11px] text-slate-500'}>{page}-бет суреті жүктелмеді</div>;
  return <img src={pageSrc(page)} alt={`Оқулықтың ${page}-беті`} loading="lazy" className={className} onError={() => setErr(true)} />;
}

export function PageViewer({ page, onClose, onChange }: { page: number | null; onClose: () => void; onChange: (p: number) => void }) {
  useEffect(() => {
    if (page == null) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && page < BOOK.pages) onChange(page + 1);
      if (e.key === 'ArrowLeft' && page > 1) onChange(page - 1);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [page, onChange]);
  return (
    <Modal open={page != null} onClose={onClose} title={`Оқулық, ${page}-бет`} wide>
      {page != null && (
        <div>
          <PageImg key={page} page={page} className="mx-auto w-full max-w-[720px] rounded-lg border border-slate-200" />
          <div className="mt-3 flex items-center justify-between">
            <button className="btn-ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}><FiChevronLeft /> {page - 1}</button>
            <span className="text-sm text-slate-500">← → пернелері</span>
            <button className="btn-ghost" disabled={page >= BOOK.pages} onClick={() => onChange(page + 1)}>{page + 1} <FiChevronRight /></button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Glossary({ onOpen }: { onOpen: (id: string) => void }) {
  const [q, setQ] = useState('');
  const all = useMemo(() => TOPICS.flatMap((t) => t.definitions.map((d) => ({ ...d, topic: t }))).sort((a, b) => a.term.localeCompare(b.term, 'kk')), []);
  const s = q.trim().toLowerCase();
  const list = all.filter((d) => !s || d.term.toLowerCase().includes(s) || d.text.toLowerCase().includes(s));
  return (
    <div>
      <div className="relative mb-4 max-w-md">
        <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input !pl-9" placeholder={`${all.length} анықтама ішінен іздеу`} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.map((d, i) => (
          <div key={i} className="card flex flex-col p-4">
            <div className="font-serif font-bold text-navy-900">{d.term}</div>
            <p className="mt-1 flex-1 text-sm text-slate-700">{d.text}</p>
            <button className="mt-3 self-start text-xs font-semibold text-gold-600 hover:underline" onClick={() => onOpen(d.topic.id)}>
              §{d.topic.num}. {d.topic.title}{d.page ? ` · ${d.page}-б.` : ''}
            </button>
          </div>
        ))}
        {list.length === 0 && <p className="text-sm text-slate-500">Нәтиже табылмады.</p>}
      </div>
    </div>
  );
}
