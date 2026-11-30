import { AUTHOR } from '../data/author';
import { Fragment, useEffect, useRef, useState } from 'react';
import { FiArrowDown, FiArrowUp, FiCopy, FiEye, FiFilePlus, FiPlus, FiPrinter, FiRefreshCw, FiSave, FiTrash2 } from 'react-icons/fi';
import { LuNotebookPen } from 'react-icons/lu';
import { TOPICS, chapterOf, topicById } from '../data/textbook';
import { REFLECTION_TYPES, VALUE_GROUPS } from '../data/methods';
import { KExtras, KStage, TASK_KINDS, WSBlock, buildExtras, buildStages, suggestGoals, valueLine } from '../data/kmzhEngine';
import { consumeOpen, readLS, uid, useMaterials, useStored, writeLS } from '../lib/storage';
import { copyText, printPage, toast } from '../lib/platform';
import { exportNodePdf } from '../lib/exporters';
import { BOLD_LABELS, KmzhInfo, exportKmzhDocx, stageCols } from '../lib/kmzhDocx';
import { ExportMenu, Field, Modal, PageHeader, Select, TopicPicker } from './ui';

export interface LessonPlan {
  v: 2; materialId?: string;
  mektep: string; pedagog: string; kuni: string; synyp: string; topicId: string;
  oquMaqsattary: string; sabaqMaqsaty: string; values: string[]; reflectionType: string;
  stages: KStage[]; extras: KExtras;
}

const DEFAULT_VALUES = ['Адал азамат', 'Әділдік', 'Жауапкершілік'];
/** Бұрынғы жұп атауларын («Әділдік және жауапкершілік») жеке құндылықтарға ауыстыру */
const splitValues = (vs: string[]) => [...new Set(vs.flatMap((v) => VALUE_GROUPS.find((g) => g.pair.toLowerCase() === v.toLowerCase())?.values ?? [v]))];

function newPlan(topicId: string, prev?: Partial<LessonPlan>): LessonPlan {
  const t = topicById(topicId) ?? TOPICS[0];
  const values = prev?.values?.length ? splitValues(prev.values) : DEFAULT_VALUES;
  const reflectionType = prev?.reflectionType ?? REFLECTION_TYPES[0];
  return {
    v: 2, mektep: prev?.mektep || AUTHOR.school, pedagog: prev?.pedagog || AUTHOR.name, kuni: new Date().toLocaleDateString('kk-KZ'), synyp: prev?.synyp ?? '9',
    topicId: t.id, oquMaqsattary: '', sabaqMaqsaty: suggestGoals(t).join('\n'), values, reflectionType,
    stages: buildStages(t, values, reflectionType), extras: buildExtras(t),
  };
}

/** HTML-де ҚМЖ жолын форматтау (DOCX-пен бірдей ереже) */
function Line({ l }: { l: string }) {
  if (l.startsWith('## ')) return <b>{l.slice(3)}</b>;
  const c = l.indexOf(':');
  if (c > 0 && c <= 45 && BOLD_LABELS.includes(l.slice(0, c).split(' (')[0])) return <><b>{l.slice(0, c + 1)}</b>{l.slice(c + 1)}</>;
  return <>{l}</>;
}
const Lines = ({ ls }: { ls: string[] }) => <>{ls.map((l, i) => <div key={i}><Line l={l} /></div>)}</>;
const td = 'border border-black px-1.5 py-1 align-top';
const th = td + ' bg-[#D9EAF7] font-bold';

function WsBlocks({ bl }: { bl: WSBlock[] }) {
  return <>{bl.map((b, i) => (
    <div key={i} className="mt-2">
      {b.h && <p className="font-bold">{b.h}</p>}
      {b.lines?.map((l, j) => <p key={j}>{l}</p>)}
      {b.table && <table className="my-1 w-full border-collapse"><tbody>{b.table.map((r, ri) => <tr key={ri} style={{ height: ri && b.minh ? b.minh / 20 : undefined }}>{r.map((v, ci) => <td key={ci} className={ri === 0 ? th : td}>{v}</td>)}</tr>)}</tbody></table>}
      {b.cut && <p className="text-[11px] italic">✂ Карточкаларды үзік сызық бойымен қиып ал.</p>}
      {Array.from({ length: b.answerLines ?? 0 }).map((_, k) => <p key={k}>{'_'.repeat(86)}</p>)}
      {b.ballLine && <p>Балл: ______</p>}
    </div>
  ))}</>;
}

export default function LessonConstructor() {
  const [ctxTopic] = useStored<string>('ctx-topic', 'p1');
  const [plan, setPlan] = useState<LessonPlan>(() => {
    const d = readLS<LessonPlan | null>('kmzh-draft', null);
    return d?.v === 2 ? d : newPlan(ctxTopic);
  });
  const [preview, setPreview] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const { save } = useMaterials();
  const ref = useRef<HTMLDivElement>(null);
  const topic = topicById(plan.topicId) ?? TOPICS[0];

  useEffect(() => {
    if (plan.values.some((v) => VALUE_GROUPS.some((g) => g.pair.toLowerCase() === v.toLowerCase()))) setPlan((p) => ({ ...p, values: splitValues(p.values) }));
  }, [plan.values, setPlan]);
  useEffect(() => {
    const m = consumeOpen('lesson');
    if (m) {
      const d = m.data as LessonPlan;
      if (d?.v === 2) setPlan({ ...d, materialId: m.id });
      else { setPlan({ ...newPlan((m.topicId as string) ?? ctxTopic), materialId: m.id }); toast('Ескі форматтағы жоспар жаңа ҚМЖ құрылымымен қайта құрастырылды', 'info'); return; }
      toast('Сақталған ҚМЖ ашылды', 'info'); return;
    }
    if (readLS('lesson-new', false)) { writeLS('lesson-new', false); setPlan(newPlan(ctxTopic, plan)); return; }
    if (plan.topicId !== ctxTopic && !plan.materialId) setPlan(newPlan(ctxTopic, plan));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { writeLS('kmzh-draft', plan); }, [plan]);

  const up = <K extends keyof LessonPlan>(k: K, v: LessonPlan[K]) => setPlan((p) => ({ ...p, [k]: v }));
  const setStage = (i: number, patch: Partial<KStage>) => setPlan((p) => ({ ...p, stages: p.stages.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const move = (from: number, to: number) => setPlan((p) => {
    if (to < 0 || to >= p.stages.length) return p;
    const st = [...p.stages]; const [x] = st.splice(from, 1); st.splice(to, 0, x); return { ...p, stages: st };
  });
  const changeTopic = (id: string) => { writeLS('ctx-topic', id); setPlan((p) => ({ ...newPlan(id, p), materialId: undefined })); };
  const setValues = (vals: string[]) => setPlan((p) => ({
    ...p, values: vals,
    stages: p.stages.map((s) => (TASK_KINDS.includes(s.kind) ? { ...s, value: valueLine(vals.length ? vals : DEFAULT_VALUES, s.kind) } : s)),
  }));
  const setReflection = (r: string) => setPlan((p) => {
    const fresh = buildStages(topic, p.values, r).find((s) => s.kind === 'reflection')!;
    return { ...p, reflectionType: r, stages: p.stages.map((s) => (s.kind === 'reflection' ? { ...fresh, id: s.id, minutes: s.minutes } : s)) };
  });
  const total = plan.stages.reduce((s, x) => s + (Number(x.minutes) || 0), 0);
  const title = `ҚМЖ_${plan.synyp}_${topic.title}`;
  const info: KmzhInfo = {
    mektep: plan.mektep, pedagog: plan.pedagog, kuni: plan.kuni, synyp: plan.synyp, bolim: chapterOf(topic).title, takyryp: topic.title,
    oquMaqsattary: plan.oquMaqsattary.split('\n').filter((x) => x.trim()), sabaqMaqsaty: plan.sabaqMaqsaty.split('\n').filter((x) => x.trim()),
  };
  const doSave = () => {
    const m = save({ id: plan.materialId, type: 'lesson', title: `ҚМЖ: §${topic.num}. ${topic.title}`, topicId: topic.id, data: { ...plan, materialId: undefined } });
    up('materialId', m.id); toast('ҚМЖ сақталды');
  };
  const exportDocx = () => {
    if (total !== 45) toast(`Ескерту: кезеңдер қосындысы ${total} минут (45 болуы керек)`, 'info');
    if (!info.oquMaqsattary.length) toast('Оқу мақсаты (код + мәтін) толтырылмаған — құжатта бос қалады', 'info');
    return exportKmzhDocx(title, info, plan.stages, plan.extras);
  };
  const asText = () => [
    'ҚЫСҚА МЕРЗІМДІ (САБАҚ) ЖОСПАРЫ', `Бөлім: ${info.bolim}`, `Сынып: ${info.synyp}`, `Сабақтың тақырыбы: ${info.takyryp}`,
    `Оқу мақсаттары: ${info.oquMaqsattary.join(' ')}`, `Сабақтың мақсаты:\n${info.sabaqMaqsaty.join('\n')}`, '',
    ...plan.stages.map((s) => stageCols(s).map((c) => c.join('\n')).join('\n— ')),
  ].join('\n\n');

  return (
    <div>
      <PageHeader icon={<LuNotebookPen />} title="Сабақ құрастырушы (ҚМЖ)" subtitle="Бекітілген ҚМЖ құрылымы: ақпарат кестесі, 9 кезең (45 минут), әр тапсырмада Дағды мен Құндылық, ЕБҚҚ кестесі мен жұмыс парағы, барлық тапсырмалардың жұмыс парақтары. Мазмұн оқулықтан алынады, бет нөмірлері жазылмайды."
        actions={<>
          <button className="btn-ghost" onClick={() => { setPlan(newPlan(topic.id, plan)); toast('Жаңа ҚМЖ ашылды', 'info'); }}><FiFilePlus /> Жаңа</button>
          <button className="btn-ghost" onClick={() => setPreview(true)}><FiEye /> Алдын ала қарау</button>
          <ExportMenu items={[{ label: 'Word (DOCX)', onClick: exportDocx }]} />
          <button className="btn-primary" onClick={doSave}><FiSave /> Сақтау</button>
        </>} />

      <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <section className="card space-y-3 p-5 xl:sticky xl:top-2 xl:self-start">
          <h2 className="text-lg font-bold">Ақпарат кестесі</h2>
          <Field label="Сынып"><Select value={plan.synyp} onChange={(v) => up('synyp', v)} options={['9', '9 «А»', '9 «Ә»', '9 «Б»', '9 «В»', '9 «Г»']} /></Field>
          <TopicPicker topicId={plan.topicId} onChange={changeTopic} compact />
          <p className="-mt-1 text-xs text-slate-500">Бөлім: <b>{chapterOf(topic).title}</b> (тарау атауынан автоматты)</p>
          <Field label="Оқу бағдарламасына сәйкес оқу мақсаттары" hint="Мақсат кодын және мәтінін оқу бағдарламасынан өзіңіз енгізіңіз (әр мақсат жеке жолда). Жүйе кодты ойдан жазбайды.">
            <textarea className="input min-h-[70px]" value={plan.oquMaqsattary} onChange={(e) => up('oquMaqsattary', e.target.value)} placeholder="9.x.x.x – …" />
          </Field>
          <Field label="Сабақтың мақсаты" hint="Өлшенетін етістіктер: анықтау, сипаттау, салыстыру, баға беру. Әр мақсат жеке жолда, нүктелі үтірмен.">
            <textarea className="input min-h-[110px]" value={plan.sabaqMaqsaty} onChange={(e) => up('sabaqMaqsaty', e.target.value)} />
          </Field>
          <div>
            <span className="label">«Адал азамат» құндылықтары (әр тапсырмадағы «Құндылық:» жолына)</span>
            <div className="space-y-2 rounded-xl border border-slate-200 p-2.5">
              {(() => {
                const chip = (v: string) => {
                  const on = plan.values.includes(v);
                  return <button key={v} type="button" onClick={() => setValues(on ? plan.values.filter((x) => x !== v) : [...plan.values, v])} className={`chip ${on ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>{on ? '✓ ' : ''}{v}</button>;
                };
                return <>
                  <div className="flex flex-wrap gap-1.5">{chip('Адал азамат')}</div>
                  {VALUE_GROUPS.map((g) => (
                    <div key={g.pair} className="flex flex-wrap items-center gap-1.5">
                      <span className="w-full text-[11px] font-semibold uppercase tracking-wide text-slate-400">{g.pair}</span>
                      {g.values.map(chip)}
                    </div>
                  ))}
                </>;
              })()}
              <p className="text-xs text-slate-500">Таңдалғаны: {plan.values.length ? plan.values.join(', ') : '—'}. Әр құндылық тапсырмаға жекелей байланыстырылады.</p>
            </div>
          </div>
          <Field label="Рефлексия түрі"><Select value={plan.reflectionType} onChange={setReflection} options={REFLECTION_TYPES} /></Field>
          <details className="rounded-xl bg-navy-50 p-3">
            <summary className="cursor-pointer text-sm font-semibold text-navy-800">Білім беру ұйымы, педагог, күні</summary>
            <div className="mt-3 space-y-2">
              <Field label="Білім беру ұйымы"><input className="input" value={plan.mektep} onChange={(e) => up('mektep', e.target.value)} /></Field>
              <Field label="Педагогтің тегі, аты, әкесінің аты"><input className="input" value={plan.pedagog} onChange={(e) => up('pedagog', e.target.value)} /></Field>
              <Field label="Күні"><input className="input" value={plan.kuni} onChange={(e) => up('kuni', e.target.value)} /></Field>
            </div>
          </details>
          <button className="btn-soft w-full" onClick={() => { setPlan((p) => ({ ...p, stages: buildStages(topic, p.values, p.reflectionType), extras: buildExtras(topic) })); toast('Кезеңдер мен жұмыс парақтары қайта құрастырылды', 'info'); }}><FiRefreshCw /> Кезеңдерді қайта құрастыру</button>
        </section>

        <section className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Сабақтың барысы</h2>
            <span className={`chip ${total === 45 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>Уақыт: {total} / 45 мин</span>
          </div>
          {plan.stages.map((s, i) => {
            const isTask = TASK_KINDS.includes(s.kind);
            return (
              <div key={s.id} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag != null) move(drag, i); setDrag(null); }}
                className={`card p-4 ${drag === i ? 'opacity-50' : ''}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <input className="input !w-auto min-w-[200px] flex-1 !py-1.5 font-semibold" value={s.title} onChange={(e) => setStage(i, { title: e.target.value })} aria-label="Кезең" />
                  <input className="input !w-auto min-w-[180px] flex-1 !py-1.5" value={s.method} onChange={(e) => setStage(i, { method: e.target.value })} placeholder="Әдіс атауы «…»" aria-label="Әдіс" />
                  <label className="flex items-center gap-1 text-sm text-slate-600"><input type="number" min={1} max={45} className="input !w-16 !py-1.5" value={s.minutes} onChange={(e) => setStage(i, { minutes: Number(e.target.value) })} /> мин</label>
                  <div className="ml-auto flex gap-1">
                    <button className="btn-ghost !min-h-[36px] !px-2" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label="Жоғары"><FiArrowUp /></button>
                    <button className="btn-ghost !min-h-[36px] !px-2" disabled={i === plan.stages.length - 1} onClick={() => move(i, i + 1)} aria-label="Төмен"><FiArrowDown /></button>
                    <button className="btn-danger !min-h-[36px] !px-2" onClick={() => setPlan((p) => ({ ...p, stages: p.stages.filter((_, j) => j !== i) }))} aria-label="Өшіру"><FiTrash2 /></button>
                  </div>
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <Field label="Педагогтің әрекеті"><textarea className="input min-h-[130px] text-[13.5px]" value={s.teacher} onChange={(e) => setStage(i, { teacher: e.target.value })} /></Field>
                  <Field label="Оқушының әрекеті"><textarea className="input min-h-[130px] text-[13.5px]" value={s.students} onChange={(e) => setStage(i, { students: e.target.value })} /></Field>
                  <Field label="Бағалау"><textarea className="input min-h-[64px] text-[13.5px]" value={s.assessment} onChange={(e) => setStage(i, { assessment: e.target.value })} /></Field>
                  <Field label="Ресурстар"><textarea className="input min-h-[64px] text-[13.5px]" value={s.resources} onChange={(e) => setStage(i, { resources: e.target.value })} /></Field>
                </div>
                {isTask && (
                  <div className="mt-3 grid gap-3 rounded-xl bg-gold-50 p-3 md:grid-cols-2">
                    <Field label="Дағды"><input className="input" value={s.skill ?? ''} onChange={(e) => setStage(i, { skill: e.target.value })} /></Field>
                    <Field label="Құндылық"><textarea className="input min-h-[44px]" value={s.value ?? ''} onChange={(e) => setStage(i, { value: e.target.value })} /></Field>
                    <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" className="h-5 w-5" checked={!!s.ebqq} onChange={(e) => setStage(i, { ebqq: e.target.checked })} /> «ЕБҚҚ оқушысына бейімделген тапсырмалар беріледі.» жолы</label>
                  </div>
                )}
              </div>
            );
          })}
          <button className="btn-ghost w-full border-dashed" onClick={() => setPlan((p) => ({ ...p, stages: [...p.stages, { id: uid(), kind: 'custom', title: 'Жаңа кезең', method: '', minutes: 3, teacher: '', students: '', assessment: '', resources: '' }] }))}><FiPlus /> Кезең қосу</button>
          <p className="text-xs text-slate-500">ЕБҚҚ кестесі, ЕБҚҚ жұмыс парағы және барлық тапсырмалардың жұмыс парақтары тақырып бойынша автоматты құрылады («Алдын ала қарау»). Тапсырма мәтінін өзгертсеңіз, жұмыс парақтарын құжатта сәйкестендіріп шығыңыз.</p>
        </section>
      </div>

      <Modal open={preview} onClose={() => setPreview(false)} title="ҚМЖ — алдын ала қарау" wide>
        <div className="mb-4 flex flex-wrap gap-2">
          <ExportMenu items={[
            { label: 'Word (DOCX)', onClick: exportDocx },
            { label: 'PDF', onClick: () => exportNodePdf(ref.current!, title) },
          ]} />
          <button className="btn-ghost" onClick={printPage}><FiPrinter /> Басып шығару</button>
          <button className="btn-ghost" onClick={() => copyText(asText())}><FiCopy /> Көшіру</button>
        </div>
        <div className="overflow-x-auto">
          <div ref={ref} className="w-[816px] bg-white p-10 text-[12.5px] leading-snug text-black" style={{ fontFamily: 'Times New Roman, serif' }}>
            <p className="text-center text-[15px] font-bold text-[#1F3A8A]">ҚЫСҚА МЕРЗІМДІ (САБАҚ) ЖОСПАРЫ</p>
            <p className="mb-2">Білім беру ұйымы: {plan.mektep || '__________________________________________'}</p>
            <table className="w-full border-collapse"><tbody>
              {([['Бөлім', [info.bolim]], ['Педагогтің тегі, аты, әкесінің аты (болған жағдайда)', [info.pedagog || '______________________________']], ['Күні', [info.kuni]],
                ['Сынып: ' + info.synyp, ['Қатысушылар саны: ______     Қатыспағандар саны: ______']], ['Сабақтың тақырыбы', [info.takyryp]],
                ['Оқу бағдарламасына сәйкес оқу мақсаттары', info.oquMaqsattary.length ? info.oquMaqsattary : ['']], ['Сабақтың мақсаты', info.sabaqMaqsaty]] as [string, string[]][]).map(([k, v]) => (
                <tr key={k}><td className={th + ' w-[28%]'}>{k}</td><td className={td}><Lines ls={v} /></td></tr>
              ))}
            </tbody></table>
            <p className="mb-1 mt-3 font-bold">Сабақтың барысы</p>
            <table className="w-full table-fixed border-collapse">
              <colgroup><col style={{ width: '15.6%' }} /><col style={{ width: '34.6%' }} /><col style={{ width: '23.7%' }} /><col style={{ width: '13.8%' }} /><col style={{ width: '12.3%' }} /></colgroup>
              <thead><tr>{['Сабақ кезеңі / уақыт', 'Педагогтің әрекеті', 'Оқушының әрекеті', 'Бағалау', 'Ресурстар'].map((h) => <th key={h} className={th + ' text-center'}>{h}</th>)}</tr></thead>
              <tbody>{plan.stages.map((s) => { const c = stageCols(s); return (
                <tr key={s.id}><td className={td + ' font-bold'}><Lines ls={c[0]} /></td>{c.slice(1).map((v, k) => <td key={k} className={td}><Lines ls={v} /></td>)}</tr>
              ); })}</tbody>
            </table>
            <p className="mb-1 mt-4 text-center font-bold text-[#1F3A8A]">ЕБҚҚ оқушысына бейімделген тапсырмалар</p>
            <table className="w-full border-collapse">
              <thead><tr>{['Сабақ кезеңі', 'ЕБҚҚ оқушысына бейімделген тапсырма', 'Дескриптор', 'Бағалау'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
              <tbody>
                {plan.extras.ebqq.map((t) => <tr key={t.kezen}><td className={td + ' font-bold'}>{t.kezen}</td><td className={td}><Lines ls={t.tapsyrma} /></td><td className={td}><Lines ls={t.deskriptor} /></td><td className={td}>{t.ball}</td></tr>)}
                <tr><td className={td + ' font-bold'}>Барлығы</td><td className={td} /><td className={td} /><td className={td + ' font-bold'}>{plan.extras.ebqqTotal}</td></tr>
              </tbody>
            </table>
            <div className="mt-1 border border-black bg-[#FFF2CC] p-1.5"><b>Ескерту:</b> {plan.extras.ebqqNote}</div>
            <p className="mb-1 mt-3 text-center font-bold text-[#1F3A8A]">Мұғалімге арналған жауаптар (ЕБҚҚ)</p>
            <table className="w-full border-collapse"><tbody>
              <tr><td className={th}>Тапсырма</td><td className={th}>Жауабы</td></tr>
              {plan.extras.ebqqAnswers.map(([a, b]) => <tr key={a}><td className={td}>{a}</td><td className={td}>{b}</td></tr>)}
            </tbody></table>
            <div className="mt-6 border-t-2 border-dashed border-slate-400 pt-4">
              <p className="text-center font-bold text-[#1F3A8A]">ЕБҚҚ ОҚУШЫСЫНА АРНАЛҒАН ЖҰМЫС ПАРАҒЫ</p>
              <p className="text-center font-bold">{info.takyryp}</p>
              <p>Аты-жөні: ______________________   Сынып: {info.synyp} «___»   Күні: ________</p>
              <WsBlocks bl={plan.extras.worksheet} />
              <p className="mt-2 font-bold">Өзімді бағалаймын</p>
              <p>□ Бәрін өзім орындадым   □ Аздап көмек керек болды   □ Көп көмек керек болды</p>
              <p className="font-bold">Жинаған балым: ______ / {plan.extras.worksheetMax}</p>
              <p className="mt-3 font-bold text-[#1F3A8A]">Мұғалімге арналған жауаптар</p>
              {plan.extras.teacherAnswers.map((l) => <p key={l}>{l}</p>)}
            </div>
            {plan.extras.sheets.map((sh) => (
              <div key={sh.title} className="mt-6 border-t-2 border-dashed border-slate-400 pt-4">
                <p className="text-center font-bold text-[#1F3A8A]">{sh.title}</p>
                <p className="text-center font-bold">{info.takyryp}</p>
                <p>{sh.who ?? `Аты-жөні: ______________________   Сынып: ${info.synyp} «___»   Күні: ________`}</p>
                <WsBlocks bl={sh.blocks} />
                {sh.selfCheck && <Fragment><p className="mt-2 font-bold">Өзімді бағалаймын</p><p>□ Бәрін өзім орындадым   □ Аздап көмек керек болды   □ Көп көмек керек болды</p></Fragment>}
                {sh.max && <p className="font-bold">Жинаған балым: ______ / {sh.max}</p>}
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
}
