import { useEffect, useRef, useState } from 'react';
import { FiCheck, FiCopy, FiEdit2, FiSave, FiTrash2, FiZap } from 'react-icons/fi';
import { LuFlaskConical } from 'react-icons/lu';
import { TOPICS, topicById } from '../data/textbook';
import { LEVELS, TASK_TYPES, Task, TaskType, generateTasks } from '../data/taskEngine';
import { consumeOpen, useMaterials, useStored, writeLS } from '../lib/storage';
import { copyText, toast } from '../lib/platform';
import { DocBlock, exportDocx, exportNodePdf } from '../lib/exporters';
import { EmptyState, ExportMenu, Field, PageHeader, Select, SourceTag, TopicPicker } from './ui';

interface TaskSet { materialId?: string; topicId: string; type: TaskType; level: number; count: number; withAnswers: boolean; tasks: Task[] }

const taskText = (t: Task, i: number, withAns: boolean) =>
  `${i + 1}. ${t.title}\n${t.instruction}\n${t.body}${withAns ? `\nЖауап үлгісі: ${t.answer}` : ''}`;

export default function TaskLab() {
  const [ctxTopic] = useStored<string>('ctx-topic', 'p1');
  const [set, setSet] = useStored<TaskSet>('tasks-draft', { topicId: ctxTopic, type: 'Сәйкестендіру', level: 1, count: 3, withAnswers: true, tasks: [] });
  const [editing, setEditing] = useState<string | null>(null);
  const { save } = useMaterials();
  const printRef = useRef<HTMLDivElement>(null);
  const topic = topicById(set.topicId) ?? TOPICS[0];

  useEffect(() => {
    const m = consumeOpen('task');
    if (m) { setSet({ ...(m.data as TaskSet), materialId: m.id }); toast('Сақталған тапсырмалар ашылды', 'info'); return; }
    if (ctxTopic !== set.topicId && set.tasks.length === 0) setSet((s) => ({ ...s, topicId: ctxTopic }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const up = <K extends keyof TaskSet>(k: K, v: TaskSet[K]) => setSet((s) => ({ ...s, [k]: v }));
  const generate = () => {
    const tasks = generateTasks(topic, set.type, set.level, set.count);
    setSet((s) => ({ ...s, tasks, materialId: undefined }));
    toast(`${tasks.length} тапсырма дайын`);
  };
  const addMore = () => setSet((s) => ({ ...s, tasks: [...s.tasks, ...generateTasks(topic, s.type, s.level, 1, Date.now() + s.tasks.length)] }));
  const patch = (id: string, p: Partial<Task>) => setSet((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...p } : t)) }));
  const title = `${set.type}: §${topic.num}. ${topic.title}`;

  const blocks = (): DocBlock[] => [
    { kind: 'title', text: `«${topic.title}» (§${topic.num}) — ${set.type.toLowerCase()}` },
    { kind: 'p', text: `Құқық негіздері, 9-сынып. ${LEVELS.find((l) => l.value === set.level)?.label}. Оқулық: ${topic.pages[0]}–${topic.pages[1]}-беттер.`, italic: true },
    ...set.tasks.flatMap((t, i): DocBlock[] => [
      { kind: 'h', text: `${i + 1}. ${t.title}` },
      { kind: 'p', text: t.instruction, bold: true },
      { kind: 'p', text: t.body },
    ]),
    ...(set.withAnswers ? [{ kind: 'h', text: 'Жауап үлгілері' } as DocBlock, ...set.tasks.map((t, i): DocBlock => ({ kind: 'p', text: `${i + 1}. ${t.answer}` }))] : []),
  ];

  return (
    <div>
      <PageHeader icon={<LuFlaskConical />} title="Тапсырма зертханасы" subtitle="Тапсырмалар оқулықтағы ұғымдар мен анықтамалар негізінде құрылады және түсіну, талдау, салыстыру, қорытынды жасау дағдыларына бағытталған. Тест генераторы емес."
        actions={set.tasks.length > 0 && <>
          <button className="btn-ghost" onClick={() => copyText(set.tasks.map((t, i) => taskText(t, i, set.withAnswers)).join('\n\n'))}><FiCopy /> Барлығын көшіру</button>
          <ExportMenu items={[
            { label: 'Word', onClick: () => exportDocx(title, blocks()) },
            { label: 'PDF', onClick: () => exportNodePdf(printRef.current!, title) },
          ]} />
          <button className="btn-primary" onClick={() => { const m = save({ id: set.materialId, type: 'task', title, topicId: topic.id, data: { ...set, materialId: undefined } }); up('materialId', m.id); toast('Тапсырмалар сақталды'); }}><FiSave /> Сақтау</button>
        </>} />

      <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
        <section className="card space-y-3 p-5 xl:sticky xl:top-2 xl:self-start">
          <TopicPicker topicId={set.topicId} onChange={(id) => { up('topicId', id); writeLS('ctx-topic', id); }} compact />
          <Field label="Тапсырма түрі"><Select value={set.type} onChange={(v) => up('type', v as TaskType)} options={[...TASK_TYPES]} /></Field>
          <Field label="Қиындық деңгейі"><Select value={set.level} onChange={(v) => up('level', Number(v))} options={LEVELS} /></Field>
          <Field label={`Тапсырмалар саны: ${set.count}`}><input type="range" min={1} max={8} value={set.count} onChange={(e) => up('count', Number(e.target.value))} className="w-full accent-[var(--color-navy-900)]" /></Field>
          <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-[var(--color-navy-900)]" checked={set.withAnswers} onChange={(e) => up('withAnswers', e.target.checked)} /> Жауап үлгісін қосу</label>
          <button className="btn-gold w-full" onClick={generate}><FiZap /> Тапсырма құрастыру</button>
          <p className="text-xs text-slate-500"><span className="tag-book mr-1">Оқулықтан</span> — тапсырма тек оқулық ұғымдарына құрылған. <span className="tag-extra mx-1">Қосымша ұсыныс</span> — жағдаят, рөл, тезис мұғалімге ұсыныс ретінде берілген, оларды өзгертуге болады.</p>
        </section>

        <section className="min-w-0">
          {set.tasks.length === 0 ? (
            <EmptyState icon={<LuFlaskConical />} title="Тапсырма әлі жоқ" text="Сол жақта тақырып пен тапсырма түрін таңдап, «Тапсырма құрастыру» батырмасын басыңыз." action={<button className="btn-primary" onClick={generate}><FiZap /> Құрастыру</button>} />
          ) : (
            <div className="space-y-3">
              {set.tasks.map((t, i) => (
                <div key={t.id} className="card p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy-900 font-bold text-gold-400">{i + 1}</span>
                    <span className="chip bg-slate-100 text-slate-700">{t.type}</span>
                    <span className="chip bg-slate-100 text-slate-700">{t.level}-деңгей</span>
                    <SourceTag book={t.source === 'book'} />
                    <div className="ml-auto flex gap-1">
                      <button className="btn-ghost !min-h-[36px] !px-2.5" onClick={() => copyText(taskText(t, i, set.withAnswers))} aria-label="Көшіру"><FiCopy /></button>
                      <button className={`${editing === t.id ? 'btn-primary' : 'btn-ghost'} !min-h-[36px] !px-2.5`} onClick={() => setEditing(editing === t.id ? null : t.id)} aria-label="Өңдеу">{editing === t.id ? <FiCheck /> : <FiEdit2 />}</button>
                      <button className="btn-danger !min-h-[36px] !px-2.5" onClick={() => up('tasks', set.tasks.filter((x) => x.id !== t.id))} aria-label="Өшіру"><FiTrash2 /></button>
                    </div>
                  </div>
                  {editing === t.id ? (
                    <div className="mt-3 space-y-2">
                      <Field label="Атауы"><input className="input" value={t.title} onChange={(e) => patch(t.id, { title: e.target.value })} /></Field>
                      <Field label="Нұсқау"><textarea className="input min-h-[60px]" value={t.instruction} onChange={(e) => patch(t.id, { instruction: e.target.value })} /></Field>
                      <Field label="Мазмұны"><textarea className="input min-h-[140px] font-mono text-[13px]" value={t.body} onChange={(e) => patch(t.id, { body: e.target.value })} /></Field>
                      <Field label="Жауап үлгісі"><textarea className="input min-h-[70px]" value={t.answer} onChange={(e) => patch(t.id, { answer: e.target.value })} /></Field>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <h3 className="text-lg font-bold">{t.title}</h3>
                      <p className="mt-1 font-medium text-navy-800">{t.instruction}</p>
                      <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-navy-50/60 p-3 font-sans text-[14px] text-slate-800">{t.body}</pre>
                      {set.withAnswers && (
                        <details className="mt-2 rounded-xl border border-gold-100 bg-gold-50 p-3 text-sm">
                          <summary className="cursor-pointer font-semibold text-gold-600">Жауап үлгісі</summary>
                          <p className="mt-1 whitespace-pre-wrap text-slate-700">{t.answer}</p>
                        </details>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <button className="btn-ghost w-full border-dashed" onClick={addMore}>+ Тағы бір тапсырма</button>
            </div>
          )}
        </section>
      </div>

      {/* PDF экспортқа арналған жасырын парақ */}
      <div className="pointer-events-none fixed -left-[9999px] top-0" aria-hidden>
        <div ref={printRef} className="w-[794px] bg-white p-10 text-[14px] text-black" style={{ fontFamily: 'Times New Roman, serif' }}>
          <h2 className="!font-serif text-xl font-bold !text-black">«{topic.title}» (§{topic.num}) — {set.type.toLowerCase()}</h2>
          <p className="mb-4 italic">Құқық негіздері, 9-сынып. Аты-жөні: ______________________ Күні: ________</p>
          {set.tasks.map((t, i) => (
            <div key={t.id} className="mb-4">
              <b>{i + 1}. {t.title}</b>
              <p className="font-semibold">{t.instruction}</p>
              <pre className="whitespace-pre-wrap" style={{ fontFamily: 'inherit' }}>{t.body}</pre>
            </div>
          ))}
          {set.withAnswers && <div className="mt-6 border-t border-black pt-3"><b>Жауап үлгілері</b>{set.tasks.map((t, i) => <p key={t.id} className="whitespace-pre-wrap">{i + 1}. {t.answer}</p>)}</div>}
        </div>
      </div>
    </div>
  );
}
