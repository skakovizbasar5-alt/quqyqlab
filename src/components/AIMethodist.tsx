import { Fragment, ReactNode, useEffect, useRef, useState } from 'react';
import { FiCopy, FiSave, FiSend, FiSquare, FiTrash2 } from 'react-icons/fi';
import { LuBot } from 'react-icons/lu';
import { TOPICS, Topic, chapterOf, topicById } from '../data/textbook';
import { consumeOpen, useMaterials, useStored, writeLS } from '../lib/storage';
import { AIStatus, ChatMsg, askAI, copyText, detectAI, toast } from '../lib/platform';
import { PageHeader, TopicPicker } from './ui';

const QUICK = [
  'Тақырыпты оқушыларға қарапайым тілмен түсіндіруге көмектес',
  'Осы тақырыпқа сәйкес 3 әдіс-тәсіл ұсын',
  'Топтық жұмыс идеяларын ұсын',
  'Сабақты қызықты бастаудың 3 жолын ұсын',
  'Күрделі ұғымды 9-сынып оқушысына мысалмен түсіндір',
  'Тапсырманы әлсіз және озат оқушыларға бейімде',
  'Рефлексия идеяларын ұсын',
  'Тақырып бойынша шығармашылық жұмыс ұсын',
];

function systemPrompt(t: Topic) {
  return `Сен — «Құқық негіздері» пәнінің (9-сынып, Қазақстан) тәжірибелі әдіскерісің. Мұғалімге қазақ тілінде, нақты әрі қысқа жауап бер.

МІНДЕТТІ ЕРЕЖЕЛЕР:
1. Ең алдымен төмендегі ОҚУЛЫҚ ДЕРЕКТЕРІНЕ сүйен. Оқулықтан алынған мәліметті жеке бөлімге «[Оқулықтан]» белгісімен, ал өз әдістемелік ұсынысыңды «[Қосымша ұсыныс]» белгісімен бастап жаз.
2. Оқулықта жоқ мәліметті оқулық мазмұны ретінде көрсетпе. Бет нөмірін ойдан шығарма — тек берілген беттерді ата.
3. Қазақстан Республикасының заң баптарын, нөмірлерін, мерзімдерін, айыппұл мөлшерлерін ойдан жазба. Нақты норма қажет болса: «Бұл норманы ресми дереккөзден (adilet.zan.kz) тексеріңіз» деп жаз. Оқулық 2019 жылы шыққанын, кейін заңнама өзгеруі мүмкін екенін ескерт.
4. ҰБТ тест сұрақтарын құрастырма.
5. Жауапты оқушының жас ерекшелігіне (14–15 жас) лайықта. Markdown: қысқа тақырыпшалар, тізімдер.

ОҚУЛЫҚ ДЕРЕКТЕРІ (А. С. Ибраева, С. Б. Гончаров. «Құқық негіздері», 9-сынып, «Мектеп», 2019):
Тарау: ${chapterOf(t).title}
Параграф: §${t.num}. ${t.title} (${t.pages[0]}–${t.pages[1]}-беттер)
«Бүгінгі сабақта»: ${t.objectives.join(' ')}
Тірек сөздер: ${t.keywords.join(', ')}
Мазмұны (қысқаша): ${t.summary.join(' ')}
Анықтамалар:
${t.definitions.map((d) => `- ${d.term}: ${d.text}${d.page ? ` (${d.page}-б.)` : ''}`).join('\n') || '- (бөлек глоссарий жоқ)'}`;
}

function inline(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : <Fragment key={i}>{p}</Fragment>));
}
function Rich({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[15px] leading-relaxed">
      {lines.map((l, i) => {
        const tagged = l.replace(/\[(Оқулықтан|Қосымша ұсыныс)\]/g, '§§$1§§');
        const parts = tagged.split(/§§(Оқулықтан|Қосымша ұсыныс)§§/);
        const render = (str: string) => {
          if (/^#{1,4}\s/.test(str)) return <span className="font-serif text-[16px] font-bold text-navy-900">{inline(str.replace(/^#+\s/, ''))}</span>;
          return inline(str);
        };
        const content = parts.map((p, j) => (j % 2 === 1 ? <span key={j} className={p === 'Оқулықтан' ? 'tag-book mr-1' : 'tag-extra mr-1'}>{p}</span> : <Fragment key={j}>{render(p.replace(/^\s*[-*]\s/, ''))}</Fragment>));
        if (!l.trim()) return <div key={i} className="h-1" />;
        if (/^\s*[-*]\s/.test(l)) return <div key={i} className="flex gap-2 pl-1"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" /><div>{content}</div></div>;
        return <div key={i}>{content}</div>;
      })}
    </div>
  );
}

export default function AIMethodist() {
  const [ctxTopic] = useStored<string>('ctx-topic', 'p1');
  const [topicId, setTopicId] = useState(ctxTopic);
  const [msgs, setMsgs] = useStored<ChatMsg[]>('ai-chat', []);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [stream, setStream] = useState('');
  const [status, setStatus] = useState<AIStatus>('checking');
  const stopRef = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);
  const { save } = useMaterials();
  const topic = topicById(topicId) ?? TOPICS[0];

  useEffect(() => {
    detectAI().then(setStatus);
    const m = consumeOpen('ai');
    if (m) { const d = m.data as { messages: ChatMsg[]; topicId: string }; setMsgs(d.messages); setTopicId(d.topicId); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs.length, stream]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    if (status !== 'artifact' && status !== 'server') { toast('AI әдіскер қосылмаған. Төмендегі нұсқаулықты қараңыз.', 'error'); return; }
    const withTopic = msgs.length === 0 ? `Тақырып: §${topic.num}. ${topic.title}.\n${q}` : q;
    const next: ChatMsg[] = [...msgs, { role: 'user', content: withTopic }];
    setMsgs(next); setInput(''); setBusy(true); setStream(''); stopRef.current = false;
    try {
      const answer = await askAI(systemPrompt(topic), next, (t) => { if (!stopRef.current) setStream(t); });
      setMsgs([...next, { role: 'assistant', content: answer }]);
    } catch (e: any) {
      if (e?.code === 'not_granted') setStatus('none');
      toast(e?.code === 'rate_limited' ? 'Сұраныстар тым жиі. Біраздан кейін қайталаңыз.' : 'AI жауап бере алмады: ' + (e?.message || 'белгісіз қате'), 'error');
      setMsgs(msgs);
    } finally { setBusy(false); setStream(''); }
  };

  const lastAnswer = [...msgs].reverse().find((m) => m.role === 'assistant');

  return (
    <div>
      <PageHeader icon={<LuBot />} title="AI әдіскер" subtitle="Әдістемелік көмекші. Жауаптарда оқулықтан алынған мәлімет «Оқулықтан», қосымша ұсыныс «Қосымша ұсыныс» белгісімен ажыратылады. Заң нормаларын ресми дереккөзден тексеріңіз."
        actions={<>
          {lastAnswer && <button className="btn-ghost" onClick={() => { save({ type: 'ai', title: `AI әдіскер: §${topic.num}. ${topic.title}`, topicId: topic.id, data: { messages: msgs, topicId: topic.id } }); toast('Сұхбат сақталды'); }}><FiSave /> Сұхбатты сақтау</button>}
          {msgs.length > 0 && <button className="btn-ghost" onClick={() => setMsgs([])}><FiTrash2 /> Жаңа сұхбат</button>}
        </>} />

      <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-4 xl:self-start">
          <div className="card space-y-3 p-4">
            <TopicPicker topicId={topic.id} onChange={(id) => { setTopicId(id); writeLS('ctx-topic', id); }} />
            <p className="text-xs text-slate-500">Таңдалған параграфтың мазмұны, тірек сөздері мен анықтамалары AI-ға контекст ретінде жіберіледі.</p>
          </div>
          <div className="card p-4">
            <div className="label">Жылдам сұраулар</div>
            <div className="grid gap-1.5">{QUICK.map((q) => <button key={q} disabled={busy} onClick={() => send(q)} className="rounded-xl bg-navy-50 px-3 py-2 text-left text-sm text-navy-900 hover:bg-navy-100 disabled:opacity-50">{q}</button>)}</div>
          </div>
        </aside>

        <section className="card flex min-h-[560px] flex-col overflow-hidden">
          {status === 'none' && (
            <div className="m-4 rounded-2xl border border-gold-400/50 bg-gold-50 p-4 text-sm text-slate-700">
              <b className="text-navy-900">AI әдіскер әлі қосылмаған.</b>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Жергілікті нұсқада: жобаның түбіріндегі <code>.env</code> файлына <code>ANTHROPIC_API_KEY=…</code> жолын жазып, <code>npm run server</code> командасымен серверді іске қосыңыз. Кілт тек серверде сақталады, браузерге берілмейді.</li>
                <li>claude.ai ішінде ашылған нұсқада: сұрау жібергенде шыққан рұқсат терезесінде келісім беріңіз, содан кейін бетті жаңартыңыз.</li>
              </ul>
              <p className="mt-2">Қалған бөлімдердің бәрі AI-сыз жұмыс істейді.</p>
            </div>
          )}
          {status === 'checking' && <div className="m-4 text-sm text-slate-500">AI қосылымы тексерілуде…</div>}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 md:p-5">
            {msgs.length === 0 && !busy && (
              <div className="grid h-full place-items-center text-center text-slate-500">
                <div><LuBot className="mx-auto text-5xl text-navy-600/40" /><p className="mt-2 max-w-sm">Тақырыпты таңдап, сұрағыңызды жазыңыз немесе жылдам сұраулардың бірін басыңыз.</p></div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
                {m.role === 'user' ? (
                  <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-navy-900 px-4 py-2.5 text-white">{m.content}</div>
                ) : (
                  <div className="max-w-[95%] rounded-2xl rounded-bl-md border border-slate-200 bg-white p-4">
                    <Rich text={m.content} />
                    <button className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-navy-900" onClick={() => copyText(m.content)}><FiCopy /> Көшіру</button>
                  </div>
                )}
              </div>
            ))}
            {busy && <div className="max-w-[95%] rounded-2xl rounded-bl-md border border-slate-200 bg-white p-4">{stream ? <Rich text={stream} /> : <span className="animate-pulse text-slate-500">Әдіскер ойлануда…</span>}</div>}
            <div ref={endRef} />
          </div>
          <form className="flex gap-2 border-t border-slate-200 p-3" onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <textarea className="input min-h-[48px] flex-1 resize-none" rows={2} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Сұрағыңызды жазыңыз…" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }} />
            {busy ? <button type="button" className="btn-ghost" onClick={() => { stopRef.current = true; }} aria-label="Тоқтату"><FiSquare /></button>
              : <button className="btn-primary" disabled={!input.trim()} aria-label="Жіберу"><FiSend /></button>}
          </form>
        </section>
      </div>
    </div>
  );
}
