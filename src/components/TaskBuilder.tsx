import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { FiAlertTriangle, FiCheck, FiCopy, FiEdit2, FiPlus, FiSave, FiTrash2 } from 'react-icons/fi';
import { LuClipboardList } from 'react-icons/lu';
import { TOPICS, chapterOf, topicById } from '../data/textbook';
import { REC, SAMPLES, recPagesLabel, samplesFor } from '../data/academy';
import { BuiltTask, KINDS, KindId, ORIGIN_LABEL, Origin, SECTION_TITLES, buildTask, candidatesFor, kindById } from '../data/taskBuilder';
import { consumeOpen, useMaterials, useStored, writeLS } from '../lib/storage';
import { copyText, toast } from '../lib/platform';
import { DocBlock, exportDocx, exportNodePdf } from '../lib/exporters';
import { EmptyState, ExportMenu, Field, PageHeader, Select, TopicPicker } from './ui';

interface Draft { v: 2; materialId?: string; topicId: string; kind: KindId; sampleId: string; tasks: BuiltTask[] }

const ORIGIN_STYLE: Record<Origin, string> = {
  sample: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
  adapted: 'bg-sky-50 text-sky-800 ring-1 ring-sky-200',
  built: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
};

const listText = (xs: string[]) => xs.join('\n');
const toList = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);

function taskPlain(t: BuiltTask, i: number, teacher: boolean) {
  const parts = [
    `${i + 1}. ${t.title}`,
    `Шарты:\n${t.condition}`,
    `Оқушы әрекеттері:\n${t.actions.map((a, j) => `${j + 1}) ${a}`).join('\n')}`,
    `Қосымша материал:\n${t.material}`,
    `Бағалау критерийлері:\n${t.criteria.map((a) => `• ${a}`).join('\n')}`,
    `Дескрипторлар:\n${t.descriptors.map((a) => `• ${a}`).join('\n')}`,
  ];
  if (teacher) parts.push(`Жауап / күтілетін нәтиже:\n${t.answer}`);
  parts.push(t.bookRef, `Ұсыным: ${t.recRef}`);
  return parts.join('\n\n');
}

export default function TaskBuilder() {
  const [ctxTopic] = useStored<string>('ctx-topic', 'p1');
  const [d, setD] = useStored<Draft>('taskbuilder-draft', { v: 2, topicId: ctxTopic, kind: 'analysis', sampleId: 'auto', tasks: [] });
  const [editing, setEditing] = useState<string | null>(null);
  const { save } = useMaterials();
  const teacherRef = useRef<HTMLDivElement>(null);
  const studentRef = useRef<HTMLDivElement>(null);
  const topic = topicById(d.topicId) ?? TOPICS[0];
  const found = useMemo(() => samplesFor(topic.id), [topic.id]);
  const cands = useMemo(() => candidatesFor(topic.id, d.kind), [topic.id, d.kind]);

  useEffect(() => {
    const m = consumeOpen('task');
    if (m) {
      const data = m.data as Partial<Draft>;
      if (data && data.v === 2) { setD({ ...(data as Draft), materialId: m.id }); toast('Сақталған тапсырмалар ашылды', 'info'); }
      else toast('Бұл материал бұрынғы «Тапсырма зертханасында» жасалған, жаңа бөлімде ашылмайды', 'error');
      return;
    }
    if (ctxTopic !== d.topicId && d.tasks.length === 0) setD((s) => ({ ...s, topicId: ctxTopic }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const up = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((s) => ({ ...s, [k]: v }));
  const pickSample = () => {
    if (d.sampleId === 'none') return undefined;
    if (d.sampleId === 'auto') return cands[0]?.s;
    return SAMPLES.find((s) => s.id === d.sampleId && s.topics.includes(topic.id)) ?? cands[0]?.s;
  };
  const build = () => {
    const t = buildTask(topic, d.kind, pickSample());
    setD((s) => ({ ...s, tasks: [...s.tasks, t] }));
    toast(`«${kindById(d.kind).label}» тапсырмасы құрастырылды`);
    setTimeout(() => document.getElementById('task-' + t.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };
  const patch = (id: string, p: Partial<BuiltTask>) => setD((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...p } : t)) }));
  const title = `Тапсырмалар: §${topic.num}. ${topic.title}`;

  const blocks = (teacher: boolean): DocBlock[] => [
    { kind: 'title', text: `«${topic.title}» (§${topic.num}) — оқулық негізінде тапсырмалар` },
    { kind: 'p', text: teacher ? `Құқық негіздері, 9-сынып. Мұғалім нұсқасы. Әдістемелік негіз: ${REC.short} (2025).` : 'Құқық негіздері, 9-сынып. Аты-жөні: ______________________  Күні: ________', italic: true },
    ...d.tasks.flatMap((t, i): DocBlock[] => [
      ...(i > 0 ? [{ kind: 'pagebreak' } as DocBlock] : []),
      { kind: 'h', text: `${i + 1}. ${t.title}` },
      ...(teacher ? [{ kind: 'p', text: `Тапсырма түрі: ${kindById(t.kind).label}. Шығу тегі: ${ORIGIN_LABEL[t.origin]}.`, italic: true } as DocBlock] : []),
      { kind: 'p', text: 'Тапсырманың шарты', bold: true },
      { kind: 'p', text: t.condition },
      { kind: 'p', text: 'Оқушы орындайтын әрекеттер', bold: true },
      { kind: 'list', items: t.actions, ordered: true },
      { kind: 'p', text: 'Қосымша материал', bold: true },
      { kind: 'box', text: teacher ? t.material : t.material.split('\n\nМұғалімге')[0] },
      { kind: 'table', head: ['Бағалау критерийі', 'Дескрипторлар'], rows: [[t.criteria.join('\n'), t.descriptors.map((x) => '• ' + x).join('\n')]], widths: [35, 65] },
      ...(teacher ? [
        { kind: 'p', text: 'Жауап / күтілетін нәтиже', bold: true } as DocBlock,
        { kind: 'p', text: t.answer } as DocBlock,
        ...(t.notes.length ? [{ kind: 'p', text: 'Ескерту', bold: true } as DocBlock, { kind: 'list', items: t.notes } as DocBlock] : []),
      ] : []),
      { kind: 'p', text: t.bookRef, italic: true },
      ...(teacher ? [{ kind: 'p', text: t.recRef, italic: true } as DocBlock] : []),
    ]),
  ];

  const fileTitle = (teacher: boolean) => `${title} — ${teacher ? 'мұғалім' : 'оқушы'}`;

  return (
    <div>
      <PageHeader icon={<LuClipboardList />} title="Оқулық негізінде тапсырма құрастыру"
        subtitle={`Құқықтық мазмұн — оқулықтан, әдіс пен құрылым — ${REC.short} (2025). Дайын үлгі болса, ол оқулыққа бейімделіп қолданылады; болмаса, тапсырма оқулық негізінде ұсынымдағы әдіспен құрастырылады.`}
        actions={d.tasks.length > 0 && <>
          <button className="btn-ghost" onClick={() => copyText(d.tasks.map((t, i) => taskPlain(t, i, true)).join('\n\n———\n\n'))}><FiCopy /> Көшіру</button>
          <ExportMenu items={[
            { label: 'Word — мұғалім нұсқасы', onClick: () => exportDocx(fileTitle(true), blocks(true)) },
            { label: 'Word — оқушы парағы', onClick: () => exportDocx(fileTitle(false), blocks(false)) },
            { label: 'PDF — мұғалім нұсқасы', onClick: () => exportNodePdf(teacherRef.current!, fileTitle(true)) },
            { label: 'PDF — оқушы парағы', onClick: () => exportNodePdf(studentRef.current!, fileTitle(false)) },
          ]} />
          <button className="btn-primary" onClick={() => { const m = save({ id: d.materialId, type: 'task', title, topicId: topic.id, data: { ...d, materialId: undefined } }); up('materialId', m.id); toast('Тапсырмалар сақталды'); }}><FiSave /> Сақтау</button>
        </>} />

      <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
        <section className="card space-y-3 p-5 xl:sticky xl:top-2 xl:self-start">
          <TopicPicker topicId={d.topicId} onChange={(id) => { setD((s) => ({ ...s, topicId: id, sampleId: 'auto' })); writeLS('ctx-topic', id); }} compact />
          <Field label="Тапсырма түрі">
            <Select value={d.kind} onChange={(v) => setD((s) => ({ ...s, kind: v as KindId, sampleId: 'auto' }))} options={KINDS.map((k, i) => ({ value: k.id, label: `${i + 1}. ${k.label}` }))} />
          </Field>

          <div className="rounded-xl border border-navy-100 bg-navy-50/50 p-3 text-sm">
            <p className="font-semibold text-navy-900">Ұсынымнан табылғаны: {found.length ? `${found.length} үлгі` : 'үлгі жоқ'}</p>
            {found.length === 0 ? (
              <p className="mt-1 text-slate-600">Бұл тақырыпқа ұсынымда дайын үлгі жоқ. Тапсырма оқулық анықтамалары негізінде ұсынымдағы әдіспен құрастырылады.</p>
            ) : (
              <Field label="Үлгі таңдау" className="mt-2">
                <Select value={d.sampleId} onChange={(v) => up('sampleId', v)} options={[
                  { value: 'auto', label: `Автоматты: ${cands[0] ? cands[0].s.title.slice(0, 48) : '—'}` },
                  ...cands.map(({ s, fit }) => ({ value: s.id, label: `${fit ? '✓ ' : '◦ '}${s.title.slice(0, 60)} (${recPagesLabel(s.recPages)})` })),
                  { value: 'none', label: 'Үлгісіз — тек оқулық негізінде' },
                ]} />
              </Field>
            )}
            {found.length > 0 && <p className="mt-2 text-xs text-slate-500">✓ — ұсынымда осы тапсырма түріне сай әдіс берілген үлгі; ◦ — жағдаяты ғана алынып, құрылымы ұсынымдағы әдіспен бейімделеді.</p>}
          </div>

          <p className="text-xs text-slate-600"><b>Әдіс:</b> {kindById(d.kind).method.note} ({recPagesLabel(kindById(d.kind).method.pages)}).</p>
          <button className="btn-gold w-full" onClick={build}><FiPlus /> Тапсырма құрастыру</button>
          <div className="space-y-1 text-xs text-slate-500">
            {(Object.keys(ORIGIN_LABEL) as Origin[]).map((o) => <p key={o}><span className={`chip mr-1 !text-[11px] ${ORIGIN_STYLE[o]}`}>{ORIGIN_LABEL[o]}</span></p>)}
          </div>
        </section>

        <section className="min-w-0">
          {d.tasks.length === 0 ? (
            <EmptyState icon={<LuClipboardList />} title="Тапсырма әлі жоқ" text="Тарау мен тақырыпты, тапсырма түрін таңдап, «Тапсырма құрастыру» батырмасын басыңыз." action={<button className="btn-primary" onClick={build}><FiPlus /> Құрастыру</button>} />
          ) : (
            <div className="space-y-4">
              {d.tasks.map((t, i) => {
                const tp = topicById(t.topicId) ?? topic;
                const ed = editing === t.id;
                return (
                  <article key={t.id} id={'task-' + t.id} className="card scroll-mt-4 p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy-900 font-bold text-gold-400">{i + 1}</span>
                      <span className="chip bg-slate-100 text-slate-700">{kindById(t.kind).label}</span>
                      <span className={`chip ${ORIGIN_STYLE[t.origin]}`}>{ORIGIN_LABEL[t.origin]}</span>
                      <span className="chip bg-slate-100 text-slate-600">§{tp.num} · {chapterOf(tp).short}</span>
                      <div className="ml-auto flex gap-1">
                        <button className="btn-ghost !min-h-[36px] !px-2.5" onClick={() => copyText(taskPlain(t, i, true))} aria-label="Көшіру"><FiCopy /></button>
                        <button className={`${ed ? 'btn-primary' : 'btn-ghost'} !min-h-[36px] !px-2.5`} onClick={() => setEditing(ed ? null : t.id)} aria-label="Өңдеу">{ed ? <FiCheck /> : <FiEdit2 />}</button>
                        <button className="btn-danger !min-h-[36px] !px-2.5" onClick={() => up('tasks', d.tasks.filter((x) => x.id !== t.id))} aria-label="Өшіру"><FiTrash2 /></button>
                      </div>
                    </div>

                    {ed ? (
                      <div className="mt-4 space-y-3">
                        <Field label={`1. ${SECTION_TITLES[0]}`}><input className="input" value={t.title} onChange={(e) => patch(t.id, { title: e.target.value })} /></Field>
                        <Field label={`2. ${SECTION_TITLES[1]}`}><textarea className="input min-h-[180px]" value={t.condition} onChange={(e) => patch(t.id, { condition: e.target.value })} /></Field>
                        <Field label={`3. ${SECTION_TITLES[2]}`} hint="Әр жол — бір әрекет"><textarea className="input min-h-[110px]" value={listText(t.actions)} onChange={(e) => patch(t.id, { actions: toList(e.target.value) })} /></Field>
                        <Field label={`4. ${SECTION_TITLES[3]}`}><textarea className="input min-h-[140px]" value={t.material} onChange={(e) => patch(t.id, { material: e.target.value })} /></Field>
                        <Field label={`5. ${SECTION_TITLES[4]}`} hint="Әр жол — бір критерий"><textarea className="input min-h-[80px]" value={listText(t.criteria)} onChange={(e) => patch(t.id, { criteria: toList(e.target.value) })} /></Field>
                        <Field label={`6. ${SECTION_TITLES[5]}`} hint="Әр жол — бір дескриптор"><textarea className="input min-h-[100px]" value={listText(t.descriptors)} onChange={(e) => patch(t.id, { descriptors: toList(e.target.value) })} /></Field>
                        <Field label={`7. ${SECTION_TITLES[6]}`}><textarea className="input min-h-[160px]" value={t.answer} onChange={(e) => patch(t.id, { answer: e.target.value })} /></Field>
                        <Field label={`8. ${SECTION_TITLES[7]}`}><textarea className="input min-h-[60px]" value={t.bookRef} onChange={(e) => patch(t.id, { bookRef: e.target.value })} /></Field>
                        <Field label={`9. ${SECTION_TITLES[8]}`}><textarea className="input min-h-[80px]" value={t.recRef} onChange={(e) => patch(t.id, { recRef: e.target.value })} /></Field>
                        <button className="btn-primary" onClick={() => setEditing(null)}><FiCheck /> Дайын</button>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3 text-[15px]">
                        <Sec n={1}><h3 className="text-lg font-bold text-navy-900">{t.title}</h3></Sec>
                        <Sec n={2}><p className="whitespace-pre-wrap leading-relaxed text-slate-800">{t.condition}</p></Sec>
                        <Sec n={3}><ol className="list-decimal space-y-0.5 pl-5">{t.actions.map((a, j) => <li key={j}>{a}</li>)}</ol></Sec>
                        <Sec n={4}><div className="whitespace-pre-wrap rounded-xl bg-navy-50/60 p-3 text-[14px] text-slate-800">{t.material}</div></Sec>
                        <div className="grid gap-3 md:grid-cols-2">
                          <Sec n={5}><ul className="list-disc space-y-0.5 pl-5">{t.criteria.map((a, j) => <li key={j}>{a}</li>)}</ul></Sec>
                          <Sec n={6}><ul className="list-disc space-y-0.5 pl-5">{t.descriptors.map((a, j) => <li key={j}>{a}</li>)}</ul></Sec>
                        </div>
                        <Sec n={7}>
                          <details className="rounded-xl border border-gold-100 bg-gold-50 p-3 text-sm" open>
                            <summary className="cursor-pointer font-semibold text-gold-600">Мұғалімге: жауап / күтілетін нәтиже</summary>
                            <p className="mt-2 whitespace-pre-wrap text-slate-700">{t.answer}</p>
                          </details>
                        </Sec>
                        <Sec n={8}><p className="text-sm text-slate-700">{t.bookRef}</p></Sec>
                        <Sec n={9}><p className="whitespace-pre-wrap text-sm text-slate-700">{t.recRef}</p></Sec>
                        {t.notes.length > 0 && (
                          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                            {t.notes.map((n, j) => <p key={j} className="flex gap-2"><FiAlertTriangle className="mt-0.5 shrink-0" />{n}</p>)}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
              <button className="btn-ghost w-full border-dashed" onClick={build}>+ Тағы бір тапсырма ({kindById(d.kind).label})</button>
            </div>
          )}
        </section>
      </div>

      {/* PDF экспортқа арналған жасырын парақтар */}
      <div className="pointer-events-none fixed -left-[9999px] top-0" aria-hidden>
        {[true, false].map((teacher) => (
          <div key={String(teacher)} ref={teacher ? teacherRef : studentRef} className="w-[794px] bg-white p-10 text-[13px] leading-snug text-black" style={{ fontFamily: 'Times New Roman, serif' }}>
            <h2 className="!font-serif text-xl font-bold !text-black">«{topic.title}» (§{topic.num}) — оқулық негізінде тапсырмалар</h2>
            <p className="mb-4 italic">{teacher ? `Құқық негіздері, 9-сынып. Мұғалім нұсқасы. Әдістемелік негіз: ${REC.short} (2025).` : 'Құқық негіздері, 9-сынып. Аты-жөні: ______________________ Күні: ________'}</p>
            {d.tasks.map((t, i) => (
              <div key={t.id} className="mb-6">
                <p className="text-[15px] font-bold">{i + 1}. {t.title}</p>
                {teacher && <p className="italic">Тапсырма түрі: {kindById(t.kind).label}. Шығу тегі: {ORIGIN_LABEL[t.origin]}.</p>}
                <p className="mt-1 font-bold">Тапсырманың шарты</p>
                <p className="whitespace-pre-wrap">{t.condition}</p>
                <p className="mt-1 font-bold">Оқушы орындайтын әрекеттер</p>
                <ol className="list-decimal pl-5">{t.actions.map((a, j) => <li key={j}>{a}</li>)}</ol>
                <p className="mt-1 font-bold">Қосымша материал</p>
                <p className="whitespace-pre-wrap border border-black p-2">{teacher ? t.material : t.material.split('\n\nМұғалімге')[0]}</p>
                <table className="mt-2 w-full border-collapse"><thead><tr><th className="border border-black p-1 text-left">Бағалау критерийі</th><th className="border border-black p-1 text-left">Дескрипторлар</th></tr></thead>
                  <tbody><tr><td className="border border-black p-1 align-top">{t.criteria.map((c, j) => <p key={j}>{c}</p>)}</td><td className="border border-black p-1 align-top">{t.descriptors.map((c, j) => <p key={j}>• {c}</p>)}</td></tr></tbody></table>
                {teacher && <><p className="mt-1 font-bold">Жауап / күтілетін нәтиже</p><p className="whitespace-pre-wrap">{t.answer}</p>
                  {t.notes.length > 0 && <><p className="mt-1 font-bold">Ескерту</p>{t.notes.map((n, j) => <p key={j}>• {n}</p>)}</>}</>}
                <p className="mt-1 italic">{t.bookRef}</p>
                {teacher && <p className="whitespace-pre-wrap italic">{t.recRef}</p>}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Sec({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{n}. {SECTION_TITLES[n - 1]}</p>
      {children}
    </div>
  );
}
