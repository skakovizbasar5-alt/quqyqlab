import { useEffect, useMemo, useRef, useState } from 'react';
import { FiCheck, FiChevronLeft, FiChevronRight, FiDownload, FiEdit2, FiEye, FiEyeOff, FiPlay, FiPlus, FiRotateCcw, FiSave, FiSearch, FiTrash2, FiUpload } from 'react-icons/fi';
import { LuListChecks } from 'react-icons/lu';
import { BOOK_LINKS, LETTERS, ORIGINAL_BANK, TestConfig, TestItem, UbtBank, UbtQ, UbtTopic, buildVariant } from '../data/ubt';
import { topicById } from '../data/textbook';
import { consumeOpen, fmtDate, useMaterials, useStored, writeLS } from '../lib/storage';
import { saveFile, toast } from '../lib/platform';
import { DocBlock, exportDocx, exportNodePdf } from '../lib/exporters';
import { go } from '../nav';
import { ConfirmButton, EmptyState, ExportMenu, Field, Modal, PageHeader, Segmented, Select } from './ui';

type Tab = 'bank' | 'build' | 'run' | 'results';
interface RunResult { id: string; name: string; title: string; score: number; total: number; date: number; wrongTopics: number[] }

function useBank(): [UbtBank, (b: UbtBank) => void, boolean] {
  const [stored, setStored] = useStored<UbtBank | null>('ubt-bank', null);
  return [stored ?? ORIGINAL_BANK, (b) => setStored(b), !!stored];
}

export default function TestBank() {
  const [tab, setTab] = useStored<Tab>('ubt-tab', 'bank');
  return (
    <div>
      <PageHeader icon={<LuListChecks />} title="ҰБТ тест жинағы" subtitle="Мұғалімнің тест жинағы: 23 тақырып, 345 сұрақ (әр тақырыпта 10 бір жауапты + 5 мәнмәтіндік). Сұрақтарды өңдеуге, нұсқа құрастыруға, экранда тест өткізуге болады." />
      <div className="mb-5 overflow-x-auto">
        <Segmented value={tab} onChange={setTab} options={[{ value: 'bank', label: 'Сұрақтар банкі' }, { value: 'build', label: 'Тест құрастыру' }, { value: 'run', label: 'Экранда тест' }, { value: 'results', label: 'Нәтижелер' }]} />
      </div>
      {tab === 'bank' && <Bank />}
      {tab === 'build' && <Builder onRun={() => setTab('run')} />}
      {tab === 'run' && <Runner />}
      {tab === 'results' && <Results />}
    </div>
  );
}

// ---------------- Сұрақтар банкі ----------------
function Bank() {
  const [bank, setBank, edited] = useBank();
  const [topicN, setTopicN] = useStored('ubt-topic', 1);
  const [q, setQ] = useState('');
  const [show, setShow] = useState(true);
  const [edit, setEdit] = useState<{ q: UbtQ; isNew: boolean } | null>(null);
  const [ctxEdit, setCtxEdit] = useState<string | null>(null);
  const topic = bank.topics.find((t) => t.n === topicN) ?? bank.topics[0];
  const s = q.trim().toLowerCase();
  const hits = useMemo(() => (s.length < 2 ? [] : bank.topics.flatMap((t) => t.questions.filter((x) => x.text.toLowerCase().includes(s) || x.options.some((o) => o.toLowerCase().includes(s))).map((x) => ({ t, x })))), [s, bank]);

  const saveTopic = (nt: UbtTopic) => setBank({ ...bank, topics: bank.topics.map((t) => (t.n === nt.n ? nt : t)) });
  const saveQ = (nq: UbtQ, isNew: boolean) => {
    const qs = isNew ? [...topic.questions, nq].sort((a, b) => a.n - b.n) : topic.questions.map((x) => (x.n === nq.n ? nq : x));
    saveTopic({ ...topic, questions: qs }); setEdit(null); toast('Сұрақ сақталды');
  };
  const exportBank = () => saveFile('ubt-test-bank.json', new Blob([JSON.stringify(bank, null, 1)], { type: 'application/json' }));
  const importBank = async (f?: File) => {
    if (!f) return;
    try {
      const j = JSON.parse(await f.text()) as UbtBank;
      if (!Array.isArray(j.topics) || !j.topics.every((t) => Array.isArray(t.questions))) throw new Error('құрылымы сәйкес емес');
      setBank(j); toast(`${j.topics.length} тақырып жүктелді`);
    } catch (e: any) { toast('Файлды оқу мүмкін болмады: ' + e.message, 'error'); }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="space-y-3 lg:sticky lg:top-2 lg:self-start">
        <div className="relative">
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input !pl-9" placeholder="Барлық сұрақтардан іздеу" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="card max-h-[62vh] overflow-y-auto p-2">
          {[1, 2, 3, 4].map((qr) => (
            <div key={qr} className="mb-1">
              <div className="px-3 py-2 text-xs font-bold uppercase tracking-wide text-gold-600">{qr}-тоқсан</div>
              {bank.topics.filter((t) => t.quarter === qr).map((t) => (
                <button key={t.n} onClick={() => { setTopicN(t.n); setQ(''); }} className={`flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-sm ${t.n === topic.n && !s ? 'bg-navy-900 text-white' : 'hover:bg-navy-50'}`}>
                  <b className={t.n === topic.n && !s ? 'text-gold-400' : 'text-navy-700'}>{t.n}.</b><span className="flex-1">{t.title}</span><span className="text-xs opacity-60">{t.questions.length}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="card space-y-2 p-3 text-sm">
          <button className="btn-ghost w-full" onClick={exportBank}><FiDownload /> Банкті JSON-ға сақтау</button>
          <label className="btn-ghost w-full"><FiUpload /> JSON жүктеу<input type="file" accept=".json,application/json" className="hidden" onChange={(e) => { importBank(e.target.files?.[0]); e.target.value = ''; }} /></label>
          {edited && <ConfirmButton className="btn-danger w-full" question="Түпнұсқаға қайтару керек пе?" onConfirm={() => { writeLS('ubt-bank', null); toast('Түпнұсқа жинақ қалпына келтірілді', 'info'); }}><FiRotateCcw /> Түпнұсқаға қайтару</ConfirmButton>}
        </div>
      </aside>

      <section className="min-w-0 space-y-3">
        {s ? (
          <>
            <h2 className="text-lg font-bold">Іздеу нәтижесі: {hits.length}</h2>
            {hits.slice(0, 60).map(({ t, x }) => <QCard key={t.n + '-' + x.n} q={x} show={show} label={`${t.n}-тақырып · ${x.n}-сұрақ`} onOpen={() => { setTopicN(t.n); setQ(''); }} />)}
          </>
        ) : (
          <>
            <div className="card flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold uppercase tracking-wide text-gold-600">{topic.quarter}-тоқсан · {topic.n}-тақырып</div>
                <h2 className="text-xl font-bold">{topic.title}</h2>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {(BOOK_LINKS[topic.n] ?? []).map((id) => { const bt = topicById(id); return bt ? <button key={id} className="tag-book hover:underline" onClick={() => { writeLS('ctx-topic', id); go('textbook'); }}>Оқулықта: §{bt.num}. {bt.title}</button> : null; })}
                </div>
              </div>
              <button className="btn-ghost" onClick={() => setShow(!show)}>{show ? <><FiEyeOff /> Жауаптарды жасыру</> : <><FiEye /> Жауаптарды көрсету</>}</button>
              <button className="btn-primary" onClick={() => setEdit({ isNew: true, q: { n: Math.max(0, ...topic.questions.map((x) => x.n)) + 1, text: '', options: ['', '', '', '', ''], answer: 0 } })}><FiPlus /> Сұрақ қосу</button>
            </div>
            <h3 className="font-bold">І бөлім. Бір дұрыс жауапты тест тапсырмалары</h3>
            {topic.questions.filter((x) => x.n <= 10).map((x) => <QCard key={x.n} q={x} show={show} onEdit={() => setEdit({ q: x, isNew: false })} onDelete={() => saveTopic({ ...topic, questions: topic.questions.filter((y) => y.n !== x.n) })} />)}
            <h3 className="pt-2 font-bold">ІІ бөлім. Мәнмәтіндік тапсырма</h3>
            <div className="card border-l-4 !border-l-gold-500 p-4">
              <div className="mb-1 flex items-center justify-between"><b className="text-navy-900">Мәнмәтін</b><button className="text-sm font-semibold text-navy-700 hover:underline" onClick={() => setCtxEdit(topic.context)}><FiEdit2 className="inline" /> Өңдеу</button></div>
              <p className="text-[15px] text-slate-700">{topic.context || '—'}</p>
            </div>
            {topic.questions.filter((x) => x.n > 10).map((x) => <QCard key={x.n} q={x} show={show} onEdit={() => setEdit({ q: x, isNew: false })} onDelete={() => saveTopic({ ...topic, questions: topic.questions.filter((y) => y.n !== x.n) })} />)}
          </>
        )}
      </section>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.isNew ? 'Жаңа сұрақ' : `${edit?.q.n}-сұрақты өңдеу`} wide>
        {edit && <QEditor q={edit.q} onSave={(nq) => saveQ(nq, edit.isNew)} />}
      </Modal>
      <Modal open={ctxEdit != null} onClose={() => setCtxEdit(null)} title="Мәнмәтінді өңдеу">
        <textarea className="input min-h-[200px]" value={ctxEdit ?? ''} onChange={(e) => setCtxEdit(e.target.value)} />
        <button className="btn-primary mt-3" onClick={() => { saveTopic({ ...topic, context: ctxEdit ?? '' }); setCtxEdit(null); toast('Мәнмәтін сақталды'); }}><FiSave /> Сақтау</button>
      </Modal>
    </div>
  );
}

function QCard({ q, show, label, onEdit, onDelete, onOpen }: { q: UbtQ; show: boolean; label?: string; onEdit?: () => void; onDelete?: () => void; onOpen?: () => void }) {
  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-navy-900 text-sm font-bold text-gold-400">{q.n}</span>
        <div className="min-w-0 flex-1">
          {label && <button className="mb-1 text-xs font-semibold text-gold-600 hover:underline" onClick={onOpen}>{label}</button>}
          <p className="font-medium text-navy-900">{q.text}</p>
          <ul className="mt-2 grid gap-1 sm:grid-cols-2">
            {q.options.map((o, i) => (
              <li key={i} className={`rounded-lg px-2.5 py-1.5 text-sm ${show && i === q.answer ? 'bg-emerald-50 font-semibold text-emerald-800 ring-1 ring-emerald-200' : 'bg-slate-50 text-slate-700'}`}><b>{LETTERS[i]})</b> {o}</li>
            ))}
          </ul>
        </div>
        {(onEdit || onDelete) && (
          <div className="flex shrink-0 gap-1">
            {onEdit && <button className="btn-ghost !min-h-[34px] !px-2" onClick={onEdit} aria-label="Өңдеу"><FiEdit2 /></button>}
            {onDelete && <ConfirmButton className="btn-danger !min-h-[34px] !px-2" onConfirm={onDelete}><FiTrash2 /></ConfirmButton>}
          </div>
        )}
      </div>
    </div>
  );
}

function QEditor({ q, onSave }: { q: UbtQ; onSave: (q: UbtQ) => void }) {
  const [d, setD] = useState<UbtQ>(q);
  const ok = d.text.trim() && d.options.every((o) => o.trim());
  return (
    <div className="space-y-3">
      <Field label="Сұрақ нөмірі" hint="1–10 — бір жауапты бөлім, 11-ден бастап — мәнмәтіндік бөлім"><input type="number" min={1} className="input !w-28" value={d.n} onChange={(e) => setD({ ...d, n: Number(e.target.value) })} /></Field>
      <Field label="Сұрақ мәтіні"><textarea className="input min-h-[80px]" value={d.text} onChange={(e) => setD({ ...d, text: e.target.value })} /></Field>
      {d.options.map((o, i) => (
        <div key={i} className="flex items-center gap-2">
          <label className={`grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-lg font-bold ${d.answer === i ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}`} title="Дұрыс жауап">
            <input type="radio" className="sr-only" checked={d.answer === i} onChange={() => setD({ ...d, answer: i })} />{LETTERS[i]}
          </label>
          <input className="input" value={o} onChange={(e) => setD({ ...d, options: d.options.map((x, j) => (j === i ? e.target.value : x)) })} placeholder={`${LETTERS[i]} нұсқасы`} />
        </div>
      ))}
      <p className="text-xs text-slate-500">Дұрыс жауапты әріпті басып белгілеңіз (жасыл).</p>
      <button className="btn-primary" disabled={!ok} onClick={() => onSave(d)}><FiCheck /> Сақтау</button>
    </div>
  );
}

// ---------------- Тест құрастыру ----------------
const defaultCfg = (): TestConfig => ({ title: 'Құқық негіздері. ҰБТ форматындағы тест', topics: [1], mode: 'full', singleCount: 10, contextCount: 1, shuffleQuestions: false, shuffleOptions: true, variants: 2, seed: Date.now() % 100000 });

function Builder({ onRun }: { onRun: () => void }) {
  const [bank] = useBank();
  const [cfg, setCfg] = useStored<TestConfig>('ubt-config', defaultCfg());
  const [preview, setPreview] = useState(false);
  const [withKey, setWithKey] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const { save } = useMaterials();
  useEffect(() => {
    const m = consumeOpen('test');
    if (m) { setCfg(m.data as TestConfig); toast('Сақталған тест ашылды', 'info'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const up = <K extends keyof TestConfig>(k: K, v: TestConfig[K]) => setCfg({ ...cfg, [k]: v });
  const variants = useMemo(() => Array.from({ length: cfg.variants }, (_, v) => buildVariant(bank, cfg, v)), [bank, cfg]);
  const avail = bank.topics.filter((t) => cfg.topics.includes(t.n));
  const maxSingles = avail.reduce((s, t) => s + t.questions.filter((q) => q.n <= 10).length, 0);
  const toggle = (n: number) => up('topics', cfg.topics.includes(n) ? cfg.topics.filter((x) => x !== n) : [...cfg.topics, n].sort((a, b) => a - b));

  const blocks = (): DocBlock[] => {
    const out: DocBlock[] = [];
    variants.forEach((items, v) => {
      if (v) out.push({ kind: 'pagebreak' });
      out.push({ kind: 'title', text: `${cfg.title}${cfg.variants > 1 ? ` — ${v + 1}-нұсқа` : ''}` });
      out.push({ kind: 'p', text: 'Аты-жөні: ____________________________   Сынып: ______   Күні: ____________' });
      let lastCtx = '';
      items.forEach((it, i) => {
        if (it.context && it.contextId !== lastCtx) { out.push({ kind: 'box', text: 'Мәнмәтін: ' + it.context }); lastCtx = it.contextId!; }
        out.push({ kind: 'p', text: `${i + 1}. ${it.text}`, bold: true });
        out.push({ kind: 'p', text: it.options.map((o, j) => `${LETTERS[j]}) ${o}`).join('\n') });
      });
    });
    if (withKey) {
      out.push({ kind: 'pagebreak' });
      out.push({ kind: 'title', text: 'Жауап кілті' });
      variants.forEach((items, v) => out.push({ kind: 'table', head: [`${v + 1}-нұсқа`, 'Жауаптар'], widths: [1800, 7800], rows: [[`${items.length} сұрақ`, items.map((it, i) => `${i + 1}-${LETTERS[it.answer]}`).join(', ')]] }));
    }
    return out;
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
      <section className="card space-y-3 p-5 xl:self-start">
        <Field label="Тест атауы"><input className="input" value={cfg.title} onChange={(e) => up('title', e.target.value)} /></Field>
        <div>
          <div className="mb-1 flex items-center justify-between"><span className="label !mb-0">Тақырыптар ({cfg.topics.length})</span><button className="text-xs font-semibold text-navy-700 hover:underline" onClick={() => up('topics', [])}>Тазалау</button></div>
          <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-2">
            {[1, 2, 3, 4].map((qr) => (
              <div key={qr}>
                <button className="mb-1 text-xs font-bold uppercase text-gold-600 hover:underline" onClick={() => up('topics', [...new Set([...cfg.topics, ...bank.topics.filter((t) => t.quarter === qr).map((t) => t.n)])].sort((a, b) => a - b))}>{qr}-тоқсан (бәрін таңдау)</button>
                {bank.topics.filter((t) => t.quarter === qr).map((t) => (
                  <label key={t.n} className="flex items-start gap-2 rounded-lg px-1 py-1 text-sm hover:bg-navy-50"><input type="checkbox" className="mt-0.5 h-4 w-4" checked={cfg.topics.includes(t.n)} onChange={() => toggle(t.n)} />{t.n}. {t.title}</label>
                ))}
              </div>
            ))}
          </div>
        </div>
        <Field label="Құрамы"><Select value={cfg.mode} onChange={(v) => up('mode', v as TestConfig['mode'])} options={[{ value: 'full', label: 'Таңдалған тақырыптардың барлық сұрағы' }, { value: 'random', label: 'Кездейсоқ іріктеу' }]} /></Field>
        {cfg.mode === 'random' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Бір жауапты (макс. ${maxSingles})`}><input type="number" min={0} max={maxSingles} className="input" value={cfg.singleCount} onChange={(e) => up('singleCount', Math.min(maxSingles, Number(e.target.value)))} /></Field>
            <Field label={`Мәнмәтін блогы (макс. ${avail.length})`}><input type="number" min={0} max={avail.length} className="input" value={cfg.contextCount} onChange={(e) => up('contextCount', Math.min(avail.length, Number(e.target.value)))} /></Field>
          </div>
        )}
        <Field label="Нұсқа саны"><Select value={cfg.variants} onChange={(v) => up('variants', Number(v))} options={[1, 2, 3, 4].map((n) => ({ value: n, label: `${n} нұсқа` }))} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={cfg.shuffleOptions} onChange={(e) => up('shuffleOptions', e.target.checked)} /> Жауап нұсқаларын араластыру</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={cfg.shuffleQuestions} onChange={(e) => up('shuffleQuestions', e.target.checked)} /> Сұрақ ретін араластыру</label>
        <button className="btn-soft w-full" onClick={() => up('seed', Date.now() % 100000)}><FiRotateCcw /> Нұсқаларды жаңарту</button>
        <p className="text-xs text-slate-500">Мәнмәтіндік блоктың 5 сұрағы әрқашан бірге, мәнмәтінімен шығады.</p>
      </section>

      <section className="min-w-0 space-y-3">
        {cfg.topics.length === 0 ? <EmptyState icon={<LuListChecks />} title="Тақырып таңдалмаған" text="Сол жақтан кемінде бір тақырыпты белгілеңіз." /> : (
          <>
            <div className="card flex flex-wrap items-center gap-3 p-4">
              <div className="flex-1"><div className="font-serif text-lg font-bold text-navy-900">{variants[0].length} сұрақ × {cfg.variants} нұсқа</div><div className="text-sm text-slate-500">Тақырыптар: {cfg.topics.join(', ')}</div></div>
              <button className="btn-ghost" onClick={() => setPreview(true)}><FiEye /> Алдын ала қарау</button>
              <ExportMenu items={[{ label: 'Word', onClick: () => exportDocx(cfg.title, blocks()) }]} />
              <button className="btn-ghost" onClick={() => { save({ type: 'test', title: `${cfg.title} (${variants[0].length} сұрақ)`, data: cfg }); toast('Тест сақталды'); }}><FiSave /> Сақтау</button>
              <button className="btn-gold" onClick={() => { writeLS('ubt-run-items', variants[0]); writeLS('ubt-run-title', cfg.title); writeLS('ubt-run-state', null); onRun(); }}><FiPlay /> Экранда өткізу</button>
            </div>
            <div className="card p-4">
              <h3 className="mb-2 font-bold">1-нұсқа: жауап кілті</h3>
              <div className="flex flex-wrap gap-1.5">{variants[0].map((it, i) => <span key={i} className="chip bg-navy-50 text-navy-800">{i + 1}-{LETTERS[it.answer]}</span>)}</div>
            </div>
            {variants[0].slice(0, 5).map((it, i) => <div key={i} className="card p-4 text-sm"><b>{i + 1}. {it.text}</b><div className="mt-1 text-slate-600">{it.options.map((o, j) => `${LETTERS[j]}) ${o}`).join('   ')}</div></div>)}
            {variants[0].length > 5 && <p className="text-sm text-slate-500">… және тағы {variants[0].length - 5} сұрақ. Толығын «Алдын ала қарау» арқылы көріңіз.</p>}
          </>
        )}
      </section>

      <Modal open={preview} onClose={() => setPreview(false)} title="Тест — алдын ала қарау" wide>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <ExportMenu items={[{ label: 'Word', onClick: () => exportDocx(cfg.title, blocks()) }, { label: 'PDF', onClick: () => exportNodePdf(ref.current!, cfg.title) }]} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={withKey} onChange={(e) => setWithKey(e.target.checked)} /> Жауап кілтін қосу</label>
        </div>
        <div className="overflow-x-auto">
          <div ref={ref} className="w-[794px] bg-white p-10 text-[13px] text-black" style={{ fontFamily: 'Times New Roman, serif' }}>
            {variants.map((items, v) => (
              <div key={v} className={v ? 'mt-8 border-t-2 border-dashed border-slate-400 pt-6' : ''}>
                <p className="text-center text-[15px] font-bold">{cfg.title}{cfg.variants > 1 ? ` — ${v + 1}-нұсқа` : ''}</p>
                <p className="mb-3">Аты-жөні: ____________________________   Сынып: ______   Күні: ____________</p>
                {items.map((it, i) => (
                  <div key={i} className="mb-2">
                    {it.context && it.contextId !== items[i - 1]?.contextId && <div className="mb-2 border border-black bg-[#F2F5FB] p-2 italic"><b>Мәнмәтін:</b> {it.context}</div>}
                    <p className="font-bold">{i + 1}. {it.text}</p>
                    <p>{it.options.map((o, j) => <span key={j} className="mr-3 inline-block">{LETTERS[j]}) {o}</span>)}</p>
                  </div>
                ))}
              </div>
            ))}
            {withKey && (
              <div className="mt-8 border-t-2 border-dashed border-slate-400 pt-6">
                <p className="text-center text-[15px] font-bold">Жауап кілті</p>
                {variants.map((items, v) => <p key={v}><b>{v + 1}-нұсқа:</b> {items.map((it, i) => `${i + 1}-${LETTERS[it.answer]}`).join(', ')}</p>)}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ---------------- Экранда тест ----------------
interface RunState { i: number; answers: (number | null)[]; name: string; started: number; finished: boolean; classMode: boolean; revealed: boolean }

function Runner() {
  const [bank] = useBank();
  const [items, setItems] = useStored<TestItem[] | null>('ubt-run-items', null);
  const [title, setTitle] = useStored<string>('ubt-run-title', '');
  const [st, setSt] = useStored<RunState | null>('ubt-run-state', null);
  const [, setResults] = useStored<RunResult[]>('ubt-results', []);
  const [quickTopic, setQuickTopic] = useState(1);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv); }, []);

  const startQuick = () => {
    const cfg: TestConfig = { ...defaultCfg(), topics: [quickTopic], seed: Date.now() % 100000 };
    const t = bank.topics.find((x) => x.n === quickTopic)!;
    setItems(buildVariant(bank, cfg, 0)); setTitle(`${t.n}-тақырып. ${t.title}`); setSt(null);
  };
  if (!items?.length) return (
    <div className="card mx-auto max-w-xl space-y-3 p-6">
      <h2 className="text-xl font-bold">Жылдам тест</h2>
      <p className="text-sm text-slate-600">Бір тақырыптың 15 сұрағын (жауап нұсқалары араластырылған) экранда өткізіңіз, немесе «Тест құрастыру» бөлімінен «Экранда өткізу» батырмасын басыңыз.</p>
      <Select value={quickTopic} onChange={(v) => setQuickTopic(Number(v))} options={bank.topics.map((t) => ({ value: t.n, label: `${t.n}. ${t.title}` }))} />
      <button className="btn-gold w-full" onClick={startQuick}><FiPlay /> Бастау</button>
    </div>
  );

  if (!st) return (
    <div className="card mx-auto max-w-xl space-y-4 p-6">
      <div className="text-xs font-semibold uppercase tracking-wide text-gold-600">{items.length} сұрақ</div>
      <h2 className="text-2xl font-bold">{title}</h2>
      <StartForm onStart={(name, classMode) => setSt({ i: 0, answers: items.map(() => null), name, started: Date.now(), finished: false, classMode, revealed: false })} />
      <button className="text-sm text-slate-500 hover:underline" onClick={() => setItems(null)}>Басқа тест таңдау</button>
    </div>
  );

  const score = items.reduce((s, it, i) => s + (st.answers[i] === it.answer ? 1 : 0), 0);
  const finish = () => {
    const wrong = [...new Set(items.filter((it, i) => st.answers[i] !== it.answer).map((it) => it.topicN))];
    setResults((r) => [{ id: String(Date.now()), name: st.name || 'Аты көрсетілмеген', title, score, total: items.length, date: Date.now(), wrongTopics: wrong }, ...r].slice(0, 300));
    setSt({ ...st, finished: true });
  };

  if (st.finished) {
    const pct = Math.round((score / items.length) * 100);
    return (
      <div className="space-y-4">
        <div className="rounded-3xl bg-navy-900 p-6 text-center text-white">
          <div className="text-sm uppercase tracking-widest text-gold-400">{st.name || 'Нәтиже'}</div>
          <div className="font-serif text-6xl font-bold">{score} / {items.length}</div>
          <div className="mt-1 text-navy-100">{pct}% · {Math.round((Date.now() - st.started) / 60000)} мин</div>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button className="btn-gold" onClick={() => setSt(null)}><FiRotateCcw /> Келесі оқушы</button>
            <button className="btn !bg-white/10 !text-white" onClick={() => setItems(null)}>Басқа тест</button>
          </div>
        </div>
        <h3 className="font-bold">Қателермен жұмыс</h3>
        {items.map((it, i) => st.answers[i] === it.answer ? null : (
          <div key={i} className="card p-4 text-sm">
            <b>{i + 1}. {it.text}</b>
            <div className="mt-1 text-red-700">Жауабы: {st.answers[i] == null ? 'жауап берілмеген' : `${LETTERS[st.answers[i]!]}) ${it.options[st.answers[i]!]}`}</div>
            <div className="text-emerald-700">Дұрыс жауап: {LETTERS[it.answer]}) {it.options[it.answer]}</div>
          </div>
        ))}
        {score === items.length && <p className="card p-4 text-emerald-700">Барлық жауап дұрыс!</p>}
      </div>
    );
  }

  const it = items[st.i];
  const chosen = st.answers[st.i];
  const answered = st.answers.filter((a) => a != null).length;
  const elapsed = Math.floor((now - st.started) / 1000);
  const choose = (j: number) => setSt({ ...st, answers: st.answers.map((a, k) => (k === st.i ? j : a)) });
  const goTo = (i: number) => setSt({ ...st, i, revealed: false });
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-semibold text-navy-900">{st.i + 1} / {items.length}</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-navy-50"><div className="h-full bg-gold-500 transition-all" style={{ width: `${(answered / items.length) * 100}%` }} /></div>
        <span className="tabular-nums text-sm text-slate-500">{String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}</span>
      </div>
      {it.context && <div className="card border-l-4 !border-l-gold-500 p-4 text-[15px] text-slate-700"><b className="text-navy-900">Мәнмәтін: </b>{it.context}</div>}
      <div className="card p-5 md:p-7">
        <p className="font-serif text-xl font-bold leading-snug text-navy-900 md:text-2xl">{st.i + 1}. {it.text}</p>
        <div className="mt-5 grid gap-2">
          {it.options.map((o, j) => {
            const reveal = st.classMode && st.revealed;
            const cls = reveal ? (j === it.answer ? 'bg-emerald-600 text-white' : chosen === j ? 'bg-red-600 text-white' : 'bg-slate-50') : chosen === j ? 'bg-navy-900 text-white' : 'bg-slate-50 hover:bg-navy-50';
            return <button key={j} onClick={() => !reveal && choose(j)} className={`flex min-h-[56px] items-center gap-3 rounded-2xl px-4 text-left text-[16px] transition ${cls}`}><b className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/20 ring-1 ring-current/20">{LETTERS[j]}</b>{o}</button>;
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-ghost" disabled={st.i === 0} onClick={() => goTo(st.i - 1)}><FiChevronLeft /> Алдыңғы</button>
        {st.classMode && <button className="btn-soft" onClick={() => setSt({ ...st, revealed: !st.revealed })}>{st.revealed ? 'Жасыру' : 'Дұрыс жауапты көрсету'}</button>}
        <div className="ml-auto flex gap-2">
          {st.i < items.length - 1 ? <button className="btn-primary" onClick={() => goTo(st.i + 1)}>Келесі <FiChevronRight /></button> : null}
          <ConfirmButton className="btn-gold" question={answered < items.length ? `${items.length - answered} сұрақ жауапсыз. Аяқтау?` : 'Тестті аяқтау?'} onConfirm={finish}><FiCheck /> Аяқтау</ConfirmButton>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((_, i) => <button key={i} onClick={() => goTo(i)} className={`h-9 w-9 rounded-lg text-sm font-semibold ${i === st.i ? 'ring-2 ring-gold-500' : ''} ${st.answers[i] != null ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{i + 1}</button>)}
      </div>
    </div>
  );
}

function StartForm({ onStart }: { onStart: (name: string, classMode: boolean) => void }) {
  const [name, setName] = useState('');
  const [classMode, setClassMode] = useState(false);
  return (
    <div className="space-y-3">
      <Field label="Оқушының аты-жөні (міндетті емес)"><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5" checked={classMode} onChange={(e) => setClassMode(e.target.checked)} /> Сынып режимі: мұғалім экранға шығарып, әр сұрақтан кейін дұрыс жауапты көрсете алады</label>
      <button className="btn-gold w-full !min-h-[52px] !text-lg" onClick={() => onStart(name.trim(), classMode)}><FiPlay /> Тестті бастау</button>
    </div>
  );
}

// ---------------- Нәтижелер ----------------
function Results() {
  const [bank] = useBank();
  const [results, setResults] = useStored<RunResult[]>('ubt-results', []);
  const weak = useMemo(() => {
    const m = new Map<number, number>();
    results.forEach((r) => r.wrongTopics.forEach((n) => m.set(n, (m.get(n) ?? 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [results]);
  const csv = () => saveFile('ubt-natizheler.csv', new Blob(['﻿Оқушы;Тест;Балл;Барлығы;%;Күні\n' + results.map((r) => [r.name, r.title, r.score, r.total, Math.round((r.score / r.total) * 100), fmtDate(r.date)].join(';')).join('\n')], { type: 'text/csv' }));
  if (!results.length) return <EmptyState icon={<LuListChecks />} title="Нәтиже әлі жоқ" text="«Экранда тест» бөлімінде өткен тесттердің нәтижелері осында сақталады." />;
  const avg = Math.round(results.reduce((s, r) => s + r.score / r.total, 0) / results.length * 100);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button className="btn-ghost" onClick={csv}><FiDownload /> CSV (Excel)</button>
        <ConfirmButton className="btn-danger" question="Барлық нәтижені өшіру керек пе?" onConfirm={() => setResults([])}><FiTrash2 /> Тазалау</ConfirmButton>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-slate-500"><th className="p-3">Оқушы</th><th className="p-3">Тест</th><th className="p-3 text-right">Балл</th><th className="p-3 text-right">%</th><th className="p-3">Күні</th></tr></thead>
            <tbody>{results.map((r) => <tr key={r.id} className="border-b border-slate-100"><td className="p-3 font-medium">{r.name}</td><td className="p-3">{r.title}</td><td className="p-3 text-right tabular-nums">{r.score}/{r.total}</td><td className="p-3 text-right tabular-nums">{Math.round((r.score / r.total) * 100)}</td><td className="whitespace-nowrap p-3 text-slate-500">{fmtDate(r.date)}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="card space-y-3 p-4">
          <div><div className="text-sm text-slate-500">Орташа нәтиже</div><div className="font-serif text-4xl font-bold text-navy-900">{avg}%</div><div className="text-sm text-slate-500">{results.length} тест</div></div>
          <div>
            <div className="label">Жиі қате жіберілген тақырыптар</div>
            {weak.length === 0 ? <p className="text-sm text-slate-600">Қате жоқ.</p> : weak.map(([n, c]) => {
              const t = bank.topics.find((x) => x.n === n);
              return <div key={n} className="flex justify-between gap-2 border-b border-slate-100 py-1.5 text-sm"><span>{n}. {t?.title}</span><span className="tabular-nums text-red-700">{c}</span></div>;
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

