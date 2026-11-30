import { Topic, chapterOf, pagesLabel } from './textbook';
import { AcademySample, COMPOSED, METHOD, REC, SampleFormat, recPagesLabel, samplesFor } from './academy';
import { uid } from '../lib/storage';

export type KindId =
  | 'analysis' | 'sitcase' | 'court' | 'source' | 'norm' | 'compare'
  | 'problem' | 'argument' | 'role' | 'research' | 'debate' | 'creative';

export interface Kind {
  id: KindId;
  label: string;
  /** Ұсынымдағы әдіс беті және оның қысқаша сипаттамасы */
  method: { pages: [number, number]; note: string };
  formats: SampleFormat[];
  keywords?: RegExp;
}

export const KINDS: Kind[] = [
  { id: 'analysis', label: 'Құқықтық жағдаятты талдау', method: { pages: [21, 22], note: 'жағдаятты талдау және шешім шығару алгоритмі (проблеманы анықтау → нормативтік материалды талдау → шешу нұсқасын ұсыну)' }, formats: ['case', 'table-case', 'format-situational', 'situations'] },
  { id: 'sitcase', label: 'Ситуациялық кейс', method: { pages: [10, 10], note: '«Ситуациялық кейс» форматы: өмірлік жағдаят, құзыреттер, күтілетін нәтижелер, мұғалімге ұсыныстар' }, formats: ['case', 'table-case', 'format-situational'] },
  { id: 'court', label: 'Сот кейсі', method: { pages: [10, 11], note: '«Сот кейсі» форматы: даулы жағдай шартты сот сатысында қаралады; судья, талапкер, жауапкер, куәгер рөлдері' }, formats: ['format-court'], keywords: /сот процес|сот отырыс|судья|сотқа шағым|сотқа жүгін|сотқа бер/i },
  { id: 'source', label: 'Мәтін немесе дереккөзді талдау', method: { pages: [11, 11], note: '«Талдамалық кейс» форматы: құжаттар мен нормативтік мәтінмен жұмыс; мәтіндегі бос орындарды толтыру тапсырмалары (22–28-беттер)' }, formats: ['format-analytic', 'fillgap', 'template'] },
  { id: 'norm', label: 'Құқықтық норманы анықтау', method: { pages: [24, 24], note: '«Құқықтық жағдаят — норма бойынша» кестесі; жағдайды талдауда қолданылатын нормаларды анықтау (62-бет)' }, formats: ['situations', 'matching', 'fillgap'], keywords: /бап|норма/i },
  { id: 'compare', label: 'Құқықтар мен міндеттерді салыстыру', method: { pages: [24, 24], note: 'жағдаяттардағы субъектілердің құқықтары мен міндеттерін талдау; салыстыру кестесін құру (33-бет)' }, formats: ['situations'], keywords: /салыстыр/i },
  { id: 'problem', label: 'Мәселені анықтау және шешім ұсыну', method: { pages: [62, 62], note: 'кейспен жұмыс алгоритмі: жағдайды талдау → шешімдер әзірлеу → талқылау → балама шешімдер → кері байланыс' }, formats: ['case', 'table-case', 'format-strategic'] },
  { id: 'argument', label: 'Дәлел келтіру', method: { pages: [11, 11], note: 'дәлел эссе («Ажар меншік иесі ме?» үлгісі) және заң тұрғысынан дәлелдеу кезеңі (62-бет)' }, formats: ['case', 'format-analytic', 'format-ethical'] },
  { id: 'role', label: 'Рөлдік тапсырма', method: { pages: [12, 12], note: '«Имитациялық кейс (рөлдік ойын)» форматы: оқушы заңгер, кеңесші т.б. рөлінде әрекет етеді' }, formats: ['format-role', 'format-court'], keywords: /рөл/i },
  { id: 'research', label: 'Топтық зерттеу жұмысы', method: { pages: [62, 62], note: 'сыныпты 3–5 адамнан топқа бөлу, капитан сайлау; топтық зерттеу жұмысы (37-бет); нәтижені 3–4 слайдпен қорғау (65-бет)' }, formats: [], keywords: /зерттеу|топтық талдау|топтарға бөл/i },
  { id: 'debate', label: 'Пікірталас тапсырмасы', method: { pages: [11, 13], note: '«Этикалық кейс» және «Стратегиялық кейс»: көп нұсқалы шешім, құқық пен мораль арасындағы таңдау төңірегінде пікірталас' }, formats: ['format-ethical', 'format-strategic'], keywords: /пікірталас|дебат|пікірсайыс|дискуссия/i },
  { id: 'creative', label: 'Шығармашылық тапсырма', method: { pages: [12, 13], note: 'иллюстрациялық кейс және комикс; эссе, пост, постер, ақпараттық парақша, инфографика (34, 37, 39-беттер)' }, formats: ['template'], keywords: /эссе|постер|пост |инфографика|парақша|плакат|презентация|мини-жоба/i },
];
export const kindById = (id: KindId) => KINDS.find((k) => k.id === id) ?? KINDS[0];

export type Origin = 'sample' | 'adapted' | 'built';
export const ORIGIN_LABEL: Record<Origin, string> = {
  sample: 'Академияның дайын үлгісі',
  adapted: 'Үлгі жағдаяты + академия әдісі',
  built: 'Оқулық негізінде, академия әдісімен',
};

export interface BuiltTask {
  id: string;
  kind: KindId;
  topicId: string;
  origin: Origin;
  sampleId?: string;
  title: string;
  condition: string;
  actions: string[];
  material: string;
  criteria: string[];
  descriptors: string[];
  answer: string;
  bookRef: string;
  recRef: string;
  notes: string[];
}

/** Үлгінің осы тапсырма түріне табиғи сәйкестігі (ұсынымның өзінде осы форма/әдіс бар ма) */
export function fits(s: AcademySample, k: Kind) {
  if (k.formats.includes(s.format)) return true;
  const text = [...s.teacher, s.analysis].join(' ');
  if (k.keywords && k.keywords.test(text)) {
    if (k.id === 'norm') return s.format === 'case' && /бап/.test(text) && s.algorithm.length > 0;
    return true;
  }
  return false;
}

export function candidatesFor(topicId: string, kind: KindId) {
  const k = kindById(kind);
  return samplesFor(topicId)
    .filter((s) => s.situation || s.items.length)
    .map((s) => ({ s, fit: fits(s, k) }))
    .sort((a, b) => Number(b.fit) - Number(a.fit));
}

// ---------- көмекші функциялар ----------
const stem = (w: string) => w.toLowerCase().replace(/[«»"(),.:;!?]/g, '').slice(0, 5);
function relevantDefs(topic: Topic, text: string, n = 3) {
  const words = new Set(text.split(/\s+/).map(stem).filter((w) => w.length >= 4));
  const scored = topic.definitions.map((d, i) => {
    const tw = (d.term + ' ' + d.text).split(/\s+/).map(stem).filter((w) => w.length >= 4);
    return { d, i, score: tw.filter((w) => words.has(w)).length + (words.has(stem(d.term.split(' ')[0])) ? 3 : 0) };
  });
  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  return scored.slice(0, Math.min(n, scored.length)).map((x) => x.d);
}
const defPage = (topic: Topic, p?: number) => (p ? `${p}-бет` : `§${topic.num}, ${pagesLabel(topic)}`);
const defLine = (topic: Topic, d: Topic['definitions'][number]) => `${d.term} — ${d.text} (оқулық, ${defPage(topic, d.page)})`;
const numbered = (xs: string[]) => xs.map((x, i) => `${i + 1}) ${x}`).join('\n');
const quoted = (xs: string[]) => {
  const out: string[] = [];
  xs.forEach((t) => { for (const m of t.matchAll(/«([^»]{6,90})»/g)) if (!/Неке|Заң|кодекс|Кодекс|Конвенция|Ұлттық|Тұтынушылар/.test(m[1])) out.push(m[1]); });
  return [...new Set(out)];
};
const teacherWith = (s: AcademySample | undefined, re: RegExp) => s?.teacher.filter((t) => re.test(t)) ?? [];

// ---------- критерийлер мен дескрипторлар (ұсынымның 63-бетіндегі критерийлерге сүйенеді) ----------
const C = METHOD.criteria.items;
const RUBRIC: Record<KindId, { criteria: string[]; descriptors: string[] }> = {
  analysis: { criteria: [C[2], C[1], C[6]], descriptors: ['жағдаяттағы негізгі фактілерді және бұзылған құқықты анықтайды', 'оқулықтағы ұғымды (анықтаманы) атап, жағдаятқа қолданады', 'шешу нұсқасын ұсынып, оны қисынды негіздейді'] },
  sitcase: { criteria: [C[2], C[3], C[8]], descriptors: ['кейіпкердің жағдайын құқықтық тұрғыдан сипаттайды', 'кейіпкерге нақты әрекет жоспарын ұсынады', 'ұсынысын оқулықтағы ұғымдармен дәлелдейді'] },
  court: { criteria: [C[8], C[2], C[7]], descriptors: ['өз рөліне сай ұстанымды тұжырымдайды', 'ұстанымын кемінде бір құқықтық ұғыммен дәлелдейді', 'қарсы тараптың уәжіне жауап береді', 'судья ретінде шешімнің салдарын ескереді'] },
  source: { criteria: [C[1], C[0], C[6]], descriptors: ['мәтіндегі негізгі ұғымдарды тауып, дұрыс қолданады', 'мәтіннен жағдаятқа қатысты ақпаратты бөліп алады', 'мәтін мен жағдаят арасындағы байланысты түсіндіреді'] },
  norm: { criteria: [C[0], C[2], C[1]], descriptors: ['әр жағдаятқа қатысты құқық саласын / ұғымды анықтайды', 'норманы (ережені) дереккөзімен (оқулық беті) көрсетеді', 'норманың неге осы жағдайға қолданылатынын түсіндіреді'] },
  compare: { criteria: [C[2], C[6], C[1]], descriptors: ['әр тараптың кемінде екі құқығын атайды', 'әр тараптың кемінде екі міндетін атайды', 'құқық пен міндеттің бұзылған тұсын анықтайды', 'қорытынды жасайды'] },
  problem: { criteria: [C[5], C[3], C[7]], descriptors: ['мәселені бір сөйлеммен нақты тұжырымдайды', 'кемінде екі шешу жолын ұсынады', 'әр шешімнің артықшылығы мен тәуекелін салыстырады', 'ең тиімді шешімді таңдап, негіздейді'] },
  argument: { criteria: [C[8], C[2], C[6]], descriptors: ['ұстанымын анық білдіреді', 'кемінде екі дәлел келтіреді, бірі — оқулықтағы ұғымға сүйенеді', 'қарсы уәжді атап, оған жауап береді', 'қорытынды жасайды'] },
  role: { criteria: [C[1], C[2], C[4]], descriptors: ['рөліне сай сөйлейді және әрекет етеді', 'құқықтық терминдерді дұрыс қолданады', 'кейіпкерге нақты құқықтық кеңес береді'] },
  research: { criteria: [C[0], C[5], C[4]], descriptors: ['зерттеу сұрағын нақтылап, ақпаратты оқулықтан жинайды', 'топ ішінде міндеттерді бөліп, бірлесіп жұмыс істейді', 'нәтижені 3–4 слайдпен немесе постермен таныстырады', 'дереккөзді (оқулық беті) көрсетеді'] },
  debate: { criteria: [C[8], C[7], C[6]], descriptors: ['өз тобының ұстанымын дәлелмен қорғайды', 'қарсы топтың уәжіне құрметпен жауап береді', 'құқықтық, этикалық, әлеуметтік қырларын ескереді', 'ортақ қорытындыға келуге үлес қосады'] },
  creative: { criteria: [C[4], C[1], C[2]], descriptors: ['өнімнің мазмұны тақырыпқа және оқулыққа сәйкес', 'кемінде екі құқықтық ұғымды дұрыс қолданады', 'идеяны түпнұсқа түрде, түсінікті жеткізеді'] },
};

const ACTIONS: Record<KindId, (q: string[]) => string[]> = {
  analysis: (q) => ['Жағдаятты екі рет оқы: алдымен жалпы мазмұнын, сосын нақты фактілерді белгіле.', 'Негізгі проблеманы анықта: бұл жағдайда қандай құқық бұзылды?', 'Оқулықтағы ұғымдар мен ережелерді (қосымша материал) талда.', q.length ? 'Сұрақтарға жауап бер.' : 'Жағдайды шешу нұсқасын ұсын.', 'Шешіміңді құқықтық тұрғыдан негізде.'],
  sitcase: () => ['Жағдаятпен таныс: кім? не болды? мәселе неде?', 'Кейіпкердің құқықтары мен міндеттерін анықта.', 'Кейіпкерге нақты не істеу керегін (әрекет алгоритмін) жаз.', 'Ұсынысыңды оқулықтағы ұғымдармен дәлелде.'],
  court: () => ['Рөлдерді бөліңдер: судья, талапкер, жауапкер, куәгер(лер), хатшы.', 'Әр тарап өз ұстанымын және дәлелдерін дайындайды (5–7 минут).', 'Сот отырысы: талапкер → жауапкер → куәгерлер → сұрақтар.', 'Судья оқулықтағы ұғымдарға сүйеніп шешім шығарады және оны түсіндіреді.', 'Сынып шешімді талқылап, балама шешімдерді атайды.'],
  source: () => ['Мәтінді (дереккөзді) мұқият оқы.', 'Негізгі ұғымдарды тауып, астын сыз.', 'Тапсырма талабын орында (бос орынды толтыр / сұраққа жауап бер).', 'Жауабыңды мәтіннен алынған дәлелмен негізде.'],
  norm: () => ['Әр жағдаятты оқып, қай құқық саласына жататынын анықта.', 'Жағдайға қолданылатын ұғымды немесе ережені оқулықтан тап (бетін көрсет).', 'Кестеге жаз: жағдаят — норма (ұғым) — неге осы норма?', 'Норманың сақталған не бұзылғанын қорытындыла.'],
  compare: () => ['Жағдаяттағы тараптарды анықта.', 'Әр тараптың құқықтары мен міндеттерін кестеге жаз.', 'Қай міндет орындалмағанын, қай құқық бұзылғанын белгіле.', 'Салыстыру негізінде қорытынды жаса.'],
  problem: () => ['Фактілерді анықта: кім? не болды? мәселе неде?', 'Заңи сұрақты тұжырымда: құқық бұзылды ма? қандай? жауапты кім?', 'Кемінде екі шешу жолын ұсын.', 'Әр шешімнің артықшылығы мен тәуекелін салыстыр.', 'Ең тиімді шешімді таңдап, негізде.'],
  argument: () => ['Сұраққа өз ұстанымыңды бір сөйлеммен жаз.', 'Кемінде екі дәлел келтір; біреуі оқулықтағы ұғымға сүйенсін.', 'Қарсы уәжді атап, оған жауап бер.', 'Қорытынды жаз (6–10 сөйлем көлемінде).'],
  role: () => ['Рөліңді және оның міндетін оқып ал.', 'Рөлге сай сөйлеу жоспарын және сұрақтарыңды дайында (5 минут).', 'Сахналау: әр рөл өз ұстанымын білдіреді.', 'Заңгер (кеңесші) рөліндегі оқушы құқықтық кеңес береді.', 'Ойыннан кейін: қай шешім заңға сай болды — талқыла.'],
  research: () => ['3–5 адамнан топ құрып, капитан сайлаңдар.', 'Зерттеу сұрағын нақтылаңдар және міндеттерді бөліңдер.', 'Оқулықтан (және мұғалім ұсынған дереккөзден) ақпарат жинаңдар.', 'Нәтижені 3–4 слайд немесе постер түрінде рәсімдеңдер.', 'Топтан бір өкіл қорғайды, басқа топтар сұрақ қояды.'],
  debate: () => ['Сынып екі топқа бөлінеді: «Иә» және «Жоқ» ұстанымы.', 'Әр топ 3 дәлел дайындайды (бірі — оқулыққа сүйенеді).', 'Пікірталас: кезекпен сөйлеу (1–2 минуттан), қарсы сұрақтар.', 'Құқықтық, этикалық, әлеуметтік қырларын салыстыру.', 'Ортақ қорытынды: заң не дейді, ымыраға келу жолы қандай?'],
  creative: () => ['Өнім түрін таңда (тапсырмадағы ұсыныстар бойынша).', 'Оқулықтан кемінде екі құқықтық ұғымды ал.', 'Өнімді жаса: мазмұны нақты, тілі түсінікті болсын.', 'Сыныпқа таныстырып, бір сұраққа жауап бер.'],
};

// ---------- негізгі құрастырушы ----------
export function buildTask(topic: Topic, kind: KindId, sample?: AcademySample): BuiltTask {
  const k = kindById(kind);
  const composed = COMPOSED[topic.id];
  const origin: Origin = sample ? (fits(sample, k) ? 'sample' : 'adapted') : 'built';
  const situation = sample?.situation ?? composed?.situation ?? '';
  const items = sample?.items ?? [];
  const questions = sample ? (sample.questions.length ? sample.questions : sample.algorithm) : composed?.questions ?? [];
  const defs = relevantDefs(topic, [situation, ...items, sample?.analysis ?? ''].join(' '), 3);
  const allDefs = topic.definitions;
  const chapter = chapterOf(topic);
  const notes: string[] = [];
  let matchKey = '';

  // --- 1–2. Атауы мен шарты ---
  const sitBlock = situation ? `Жағдаят: ${situation}` : '';
  const itemsBlock = items.length ? `\n${numbered(items)}` : '';
  const qBlock = questions.length ? `\n\nСұрақтар:\n${numbered(questions)}` : '';
  let title = '';
  let condition = '';
  const name = sample?.format === 'table-case' ? topic.title : sample ? sample.title.replace(/^\d-кейс[:.]\s*/, '').replace(/\s*\(формат үлгісі\)|\s*\(үлгі\)|\s*\(1-кесте\)/, '') : composed?.title ?? topic.title;

  switch (kind) {
    case 'analysis':
      title = `Құқықтық жағдаятты талдау: ${name}`;
      condition = `Берілген жағдаятты талдап, шешім шығарыңыз.\n\n${sitBlock}${itemsBlock}${qBlock || `\n\nШешім алгоритмі:\n${numbered(METHOD.simpleAlgorithm.items)}`}`;
      break;
    case 'sitcase':
      title = `Ситуациялық кейс: ${name}`;
      condition = `${sitBlock}${itemsBlock}\n\nКейіпкердің орнында не істеу керек? Оның құқықтары мен міндеттерін анықтап, нақты әрекет жоспарын ұсыныңыз.${qBlock}`;
      break;
    case 'court':
      title = `Сот кейсі: ${name}`;
      condition = `Төмендегі даулы жағдай шартты сот отырысында қаралады.\n\n${sitBlock}${itemsBlock}\n\nРөлдер: судья, талапкер, жауапкер, куәгер(лер). Тараптар өз ұстанымын оқулықтағы ұғымдарға сүйеніп дәлелдейді; судья шешім шығарып, оны түсіндіреді.${qBlock}`;
      break;
    case 'source': {
      title = `Мәтінмен жұмыс: ${name}`;
      if (sample && (sample.format === 'fillgap' || sample.format === 'template' || sample.format === 'matching')) {
        condition = `${sample.format === 'fillgap' ? 'Мәтіндегі бос орындарды қажетті сөздермен толтырыңыз.' : 'Мәтінмен (үлгімен) танысып, тапсырманы орындаңыз.'}\n\n${situation}`;
      } else {
        const d = (defs.length ? defs : allDefs).slice(0, 3);
        condition = `Оқулықтан алынған мәтінді (анықтамаларды) оқып, жағдаятқа қолданыңыз.\n\nДереккөз — оқулық, §${topic.num}:\n${d.map((x) => `• ${x.term}: ${x.text} (${defPage(topic, x.page)})`).join('\n')}\n\n${sitBlock}${itemsBlock}\n\nТапсырма:\n1) Мәтінде қандай негізгі ұғымдар мен белгілер аталған?\n2) Жағдаяттағы қай факт осы ұғымдарға сәйкес келеді?\n3) Мәтінге сүйеніп, жағдаятқа баға беріңіз.`;
      }
      break;
    }
    case 'norm': {
      title = `Құқықтық норманы анықтау: ${name}`;
      if (sample?.format === 'matching') {
        const ds = allDefs.slice(0, 5);
        const order = ds.map((_, i) => (i * 2 + 1) % ds.length).filter((v, i, a) => a.indexOf(v) === i);
        while (order.length < ds.length) order.push(ds.findIndex((_, i) => !order.includes(i)));
        const letter = (i: number) => String.fromCharCode(1040 + i);
        condition = `Оқулықтағы ұғымдарды анықтамасымен сәйкестендіріңіз (ұсынымдағы сәйкестендіру тапсырмасының үлгісі бойынша).\n\nҰғымдар:\n${numbered(ds.map((d) => d.term))}\n\nАнықтамалар:\n${order.map((oi, j) => `${letter(j)}) ${ds[oi].text}`).join('\n')}`;
        matchKey = ds.map((d, i) => `${i + 1} — ${letter(order.indexOf(i))} (${d.term}, ${defPage(topic, d.page)})`).join('; ');
        notes.push(`Ұсынымдағы сәйкестендіру тапсырмасы (${recPagesLabel(sample.recPages)}) оқулық ұғымдары мен анықтамаларына бейімделді: ұғымдар мен анықтамалар оқулықтан алынды.`);
      } else if (sample?.format === 'fillgap') {
        condition = `Мәтіндегі бос орындарға тиісті құқықтық ұғымдарды жазыңыз, содан кейін әр ұғымның оқулықтағы анықтамасын тауып, бетін көрсетіңіз.\n\n${situation}`;
      } else {
        const list = items.length ? items : [situation];
        condition = `Әр жағдаятқа қолданылатын құқықтық норманы (ұғымды, ережені) анықтаңыз және кестені толтырыңыз: «Жағдаят» | «Қолданылатын норма / ұғым (дереккөзі)» | «Неге?»\n\n${numbered(list)}\n\nКөмекші ұғымдар (оқулық, §${topic.num}): ${allDefs.map((d) => d.term).join('; ')}.`;
      }
      break;
    }
    case 'compare':
      title = `Құқықтар мен міндеттерді салыстыру: ${name}`;
      condition = `${sitBlock}${itemsBlock}\n\nЖағдаяттағы тараптардың құқықтары мен міндеттерін салыстырыңыз. Кестені толтырыңыз: «Тарап» | «Құқықтары» | «Міндеттері» | «Бұзылды ма? Қалай?» | «Оқулықтағы негіз (беті)».`;
      break;
    case 'problem':
      title = `Мәселені анықтау және шешім ұсыну: ${name}`;
      condition = `${sitBlock}${itemsBlock}\n\n1) Жағдайдағы негізгі мәселені анықтаңыз.\n2) Заңи сұрақты тұжырымдаңыз: құқық бұзылды ма? қандай? жауапты кім?\n3) Кемінде екі шешу жолын ұсынып, олардың артықшылығы мен тәуекелін салыстырыңыз.\n4) Ең тиімді шешімді таңдап, негіздеңіз.${qBlock ? `\n\nКөмекші сұрақтар:\n${numbered(questions.slice(0, 4))}` : ''}`;
      break;
    case 'argument': {
      const thesis = questions.find((q) => /ма\?|ме\?|ба\?|бе\?|па\?|пе\?|дұрыс|орынды|заңды/i.test(q)) ?? questions[0] ?? `«${topic.title}» тақырыбы бойынша жағдаятқа баға беріңіз.`;
      title = `Дәлел келтіру: ${name}`;
      condition = `${sitBlock}${itemsBlock}\n\nСұрақ: ${thesis}\n\nӨз ұстанымыңызды білдіріп, кемінде екі дәлел келтіріңіз (біреуі оқулықтағы ұғымға сүйенсін), қарсы уәжге жауап беріп, қорытынды жасаңыз.`;
      break;
    }
    case 'role': {
      const roleRec = teacherWith(sample, /рөл/i)[0];
      title = `Рөлдік тапсырма: ${name}`;
      condition = `${sitBlock}${itemsBlock}\n\n${roleRec ? `Рөлдік ойын (ұсынымдағы әдістемелік ұсыныс бойынша): ${roleRec.replace(/^\d+\.\s*/, '')}` : 'Рөлдер: жағдаят кейіпкерлері, заңгер (құқықтық кеңесші), бақылаушы-сарапшы.'}\n\nЗаңгер рөліндегі оқушы кейіпкерге оқулықтағы ұғымдарға сүйеніп құқықтық кеңес береді; басқалары өз кейіпкерінің ұстанымын білдіреді.`;
      break;
    }
    case 'research': {
      const rq = questions.slice(0, 3);
      const rec = teacherWith(sample, /зерттеу|топ/i)[0];
      title = `Топтық зерттеу: ${name}`;
      condition = `${sitBlock}${itemsBlock}\n\nТоптарға (3–5 оқушы) бөлініп, жағдаятқа байланысты мәселені зерттеңіздер.${rec ? `\nҰсынымдағы әдістемелік ұсыныс: ${rec.replace(/^\d+\.\s*/, '')}` : ''}\n\nЗерттеу сұрақтары:\n${numbered(rq.length ? rq : [`«${topic.title}» тақырыбындағы негізгі ұғымдар жағдаятқа қалай қатысты?`, 'Мұндай жағдайда азамат қайда жүгіне алады?', 'Осындай жағдайдың алдын алу үшін не істеу керек?'])}\n\nНәтиже: 3–4 слайд немесе постер; топтан бір өкіл қорғайды.`;
      break;
    }
    case 'debate': {
      const rec = teacherWith(sample, /пікірталас|дебат|пікірсайыс|дискуссия/i)[0];
      const thesis = quoted(sample ? [rec ?? ''] : [])[0];
      const q = questions.find((x) => /ма\?|ме\?|ба\?|бе\?|па\?|пе\?/.test(x)) ?? questions[0];
      title = `Пікірталас: ${name}`;
      condition = `${sitBlock}${itemsBlock}\n\nПікірталас тақырыбы: ${thesis ? `«${thesis}»` : q ?? `«${topic.title}» бойынша жағдаятқа қатысты ұстаным`}\n${rec ? `Ұсынымдағы әдістемелік ұсыныс: ${rec.replace(/^\d+\.\s*/, '')}\n` : ''}\nСынып екі топқа бөлінеді: бірі ұстанымды жақтайды, екіншісі қарсы шығады. Әр топ дәлелдерін оқулыққа сүйеніп дайындайды; соңында ортақ қорытынды жасалады.`;
      break;
    }
    case 'creative': {
      const recs = teacherWith(sample, k.keywords!);
      const topics = quoted(recs);
      title = `Шығармашылық тапсырма: ${name}`;
      condition = `${sitBlock}${itemsBlock}\n\nТөмендегі өнімдердің бірін жасаңыз:\n${topics.length ? topics.map((t) => `• «${t}» тақырыбында эссе / пост / постер`).join('\n') + '\n' : ''}• жағдаят бойынша 4–6 кадрлық комикс (иллюстрациялық кейс)\n• «${topic.title}» тақырыбына ақпараттық парақша немесе инфографика\n\nӨнімде оқулықтағы кемінде екі ұғымды дұрыс қолданыңыз.`;
      if (recs.length) notes.push(`Ұсынымдағы шығармашылық ұсыныстар: ${recs.map((r) => r.replace(/^\d+\.\s*/, '')).join(' ')}`);
      break;
    }
  }

  // --- 4. Қосымша материал ---
  const mat: string[] = [];
  mat.push(`Оқулықтан (§${topic.num} «${topic.title}», ${pagesLabel(topic)}):\n${(defs.length ? defs : allDefs).map((d) => '• ' + defLine(topic, d)).join('\n')}`);
  if (topic.summary[0]) mat.push(`Оқулық мазмұнынан (қысқаша): ${topic.summary[0]}`);
  if (sample?.teacher.length) mat.push(`Мұғалімге — ұсынымдағы әдістемелік ұсыныстар (${recPagesLabel(sample.recPages)}):\n${sample.teacher.map((t) => '• ' + t.replace(/^\d+\.\s*/, '')).join('\n')}`);
  if (sample?.competences) mat.push(`Ұсынымдағы құзыреттер: ${sample.competences}.`);

  // --- 7. Жауап / күтілетін нәтиже ---
  const ans: string[] = [];
  if (sample?.analysis) ans.push(`Ұсынымдағы құқықтық талдау / шешім (${recPagesLabel(sample.recPages)}):\n${sample.analysis}`);
  if (sample?.expected) ans.push(`Ұсынымдағы күтілетін нәтиже: ${sample.expected}`);
  if (matchKey) ans.push(`Сәйкестендіру кілті (оқулық бойынша): ${matchKey}.`);
  if (!sample?.analysis && !sample?.expected) ans.push(sample ? 'Ұсынымда бұл үлгіге дайын жауап берілмеген; күтілетін нәтиже оқулық бойынша құрылды.' : 'Күтілетін нәтиже оқулықтағы анықтамалар бойынша құрылды.');
  ans.push(`Оқулық бойынша сүйенетін ұғымдар:\n${(defs.length ? defs : allDefs).map((d) => '• ' + defLine(topic, d)).join('\n')}`);
  ans.push(`Күтілетін нәтиже (${k.label.toLowerCase()}): ${RUBRIC[kind].descriptors.join('; ')}.`);

  // --- 8–9. Дереккөздер ---
  const bookRef = `Оқулық: А. С. Ибраева, С. Б. Гончаров. «Құқық негіздері», 9-сынып. – Алматы: Мектеп, 2019. ${chapter?.title ?? ''} тарауы, §${topic.num} «${topic.title}», ${pagesLabel(topic)}.`;
  const recParts: string[] = [];
  if (sample) recParts.push(`${origin === 'sample' ? 'Дайын үлгі' : 'Жағдаят алынған үлгі'}: «${sample.title}» — ${recPagesLabel(sample.recPages)}${sample.om ? `; ұсынымда көрсетілген оқу мақсаты: ${sample.om}` : ''}. ${sample.author}.`);
  recParts.push(`Әдіс және құрылым: ${k.method.note} — ${recPagesLabel(k.method.pages)}; бағалау критерийлері — ${recPagesLabel(METHOD.criteria.pages)}.`);
  const recRef = `${REC.full}\n${recParts.join('\n')}`;

  if (origin === 'adapted') notes.push(`Бұл «${k.label}» тапсырмасы ұсынымда дайын күйінде жоқ: жағдаят ұсынымнан алынды (${recPagesLabel(sample!.recPages)}), тапсырма құрылымын платформа ұсынымдағы әдіс бойынша құрастырды.`);
  if (origin === 'built' && composed) notes.push('Жағдаятты платформа құрастырды: ол оқулықта да, ұсынымда да жоқ. Құқықтық мазмұны тек оқулық анықтамаларына сүйенеді — мұғалім тексеріп, өңдейді.');
  if (sample && sample.grade !== '9') notes.push(`Үлгі ұсынымда ${sample.grade}-сыныптарға арналған; 9-сыныпқа бейімдеп қолданыңыз.`);
  if (sample && /бап|Кодекс|кодекс|Заң/.test(sample.analysis + sample.situation + sample.teacher.join(' ')))
    notes.push('Ұсынымдағы заң баптарына сілтемелер оқулықта берілмеуі мүмкін. Нормалардың қолданыстағы редакциясын adilet.zan.kz сайтынан тексеріңіз (оқулық 2019 жылғы).');

  return {
    id: uid(), kind, topicId: topic.id, origin, sampleId: sample?.id,
    title, condition: condition.trim(), actions: ACTIONS[kind](questions),
    material: mat.join('\n\n'), criteria: RUBRIC[kind].criteria.map((c) => c[0].toUpperCase() + c.slice(1)), descriptors: RUBRIC[kind].descriptors,
    answer: ans.join('\n\n'), bookRef, recRef, notes,
  };
}

export const SECTION_TITLES = [
  'Тапсырма атауы', 'Тапсырманың толық шарты', 'Оқушы орындайтын әрекеттер', 'Қосымша материал немесе дерек',
  'Бағалау критерийлері', 'Дескрипторлар', 'Мұғалімге арналған жауап немесе күтілетін нәтиже',
  'Оқулықтағы тақырып пен бет', 'Ұсынымның пайдаланылған беті',
];
