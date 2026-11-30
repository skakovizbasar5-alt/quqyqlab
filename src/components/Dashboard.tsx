import { AUTHOR } from '../data/author';
import { FiArrowRight, FiClock, FiPlus } from 'react-icons/fi';
import { LuBookOpen, LuListChecks, LuPlay, LuScale } from 'react-icons/lu';
import { NAV, go } from '../nav';
import { TOPICS, topicById } from '../data/textbook';
import { MATERIAL_LABELS, MATERIAL_ROUTES, fmtDate, requestOpen, useMaterials, useStored, writeLS } from '../lib/storage';
import { EmptyState } from './ui';

export default function Dashboard() {
  const { items } = useMaterials();
  const [recentTopics] = useStored<string[]>('recent-topics', []);
  const [favs] = useStored<string[]>('favorites', []);
  const termCount = TOPICS.reduce((s, t) => s + t.definitions.length, 0);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Қайырлы таң' : hour < 18 ? 'Қайырлы күн' : 'Қайырлы кеш';

  const quick = [
    { label: 'Жаңа сабақ жоспары', icon: <FiPlus />, act: () => { writeLS('lesson-new', true); go('lesson'); } },
    { label: 'Кейс құрастыру', icon: <FiPlus />, act: () => go('tasks') },
    { label: 'ҰБТ тест құрастыру', icon: <LuListChecks />, act: () => { writeLS('ubt-tab', 'build'); go('tests'); } },
    { label: 'Экранда тест', icon: <LuPlay />, act: () => { writeLS('ubt-tab', 'run'); go('tests'); } },
    { label: 'Оқулықты ашу', icon: <LuBookOpen />, act: () => go('textbook') },
  ];

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-3xl bg-navy-900 px-6 py-8 text-white md:px-10 md:py-10">
        <svg className="pointer-events-none absolute -right-10 -top-6 h-[120%] w-auto opacity-[0.13]" viewBox="0 0 200 200" aria-hidden>
          <g fill="none" stroke="#dcbb6a" strokeWidth="3">
            <line x1="100" y1="25" x2="100" y2="175" /><line x1="40" y1="55" x2="160" y2="55" /><circle cx="100" cy="25" r="7" />
            <path d="M40 55 L18 110 H62 Z" /><path d="M160 55 L138 110 H182 Z" /><path d="M14 110 Q40 135 66 110" /><path d="M134 110 Q160 135 186 110" />
            <path d="M70 175 H130" /><path d="M80 165 H120" />
          </g>
        </svg>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-gold-600 via-gold-400 to-gold-600" />
        <div className="relative max-w-2xl">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-[0.18em] text-gold-400"><LuScale /> Quqyq.AI</div>
          <div className="mt-1 text-xs text-navy-100/70">Авторы: {AUTHOR.name}, {AUTHOR.school}</div>
          <h1 className="mt-3 text-3xl font-bold !text-white md:text-[44px] md:leading-[1.05]">Қош келдіңіз, {AUTHOR.short}!</h1>
          <p className="mt-3 text-[16px] text-navy-100/90">{greet}! «Құқық негіздері» 9-сынып оқулығына негізделген әдістемелік кабинетіңіз дайын: тақырыпты табыңыз, сабақты жинаңыз, тапсырма мен ҰБТ тестін дайындаңыз.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {quick.map((q) => (
              <button key={q.label} onClick={q.act} className="btn !bg-white/10 !text-white ring-1 ring-white/20 hover:!bg-white/20">{q.icon}{q.label}</button>
            ))}
          </div>
        </div>
        <dl className="relative mt-8 grid max-w-xl grid-cols-3 gap-3">
          {[['28', 'параграф'], [String(termCount), 'анықтама'], ['345', 'ҰБТ сұрағы']].map(([n, l]) => (
            <div key={l} className="rounded-2xl bg-white/5 px-4 py-3 ring-1 ring-white/10">
              <dt className="sr-only">{l}</dt>
              <dd className="font-serif text-3xl font-bold text-gold-400">{n}</dd>
              <div className="text-sm text-navy-100/80">{l}</div>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Платформа мүмкіндіктері</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {NAV.filter((n) => n.id !== 'dashboard').map((n) => {
            const Icon = n.icon;
            return (
              <a key={n.id} href={'#' + n.id} className="card group flex flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:border-gold-400">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-navy-50 text-xl text-navy-800 transition group-hover:bg-navy-900 group-hover:text-gold-400"><Icon /></div>
                <div>
                  <div className="font-semibold text-navy-900">{n.label}</div>
                  <div className="mt-1 text-sm text-slate-600">{n.desc}</div>
                </div>
                <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-gold-600">Ашу <FiArrowRight className="transition group-hover:translate-x-0.5" /></span>
              </a>
            );
          })}
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div>
          <h2 className="mb-3 text-xl font-bold">Соңғы материалдар</h2>
          {items.length === 0 ? (
            <EmptyState icon={<FiClock />} title="Әзірге материал жоқ" text="Сабақ жоспарын, тапсырманы немесе тестті сақтағанда, олар осында шығады." action={<button className="btn-primary" onClick={() => go('lesson')}><FiPlus /> Алғашқы сабақ жоспары</button>} />
          ) : (
            <ul className="card divide-y divide-slate-100">
              {items.slice(0, 6).map((m) => (
                <li key={m.id}>
                  <button className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-navy-50/60" onClick={() => { requestOpen(m); go(MATERIAL_ROUTES[m.type] as any); }}>
                    <span className="tag-book shrink-0">{MATERIAL_LABELS[m.type]}</span>
                    <span className="min-w-0 flex-1 truncate font-medium text-navy-900">{m.title}</span>
                    <span className="hidden shrink-0 text-xs text-slate-500 sm:inline">{fmtDate(m.updatedAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h2 className="mb-3 text-xl font-bold">Жуырда ашылған тақырыптар</h2>
          <div className="card p-2">
            {[...new Set([...recentTopics, ...favs])].slice(0, 6).map((id) => topicById(id)).filter(Boolean).map((t) => (
              <button key={t!.id} className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-navy-50" onClick={() => { writeLS('ctx-topic', t!.id); go('textbook'); }}>
                <span className="text-sm font-medium text-navy-900">§{t!.num}. {t!.title}</span>
                <span className="shrink-0 text-xs text-slate-500">{t!.pages[0]}–{t!.pages[1]} б.</span>
              </button>
            ))}
            {recentTopics.length === 0 && favs.length === 0 && (
              <div className="p-3 text-sm text-slate-600">
                Оқулық навигаторынан тақырып ашыңыз — ол осы тізімге қосылады.
                <button className="btn-soft mt-3 w-full" onClick={() => go('textbook')}>Оқулықты ашу</button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
