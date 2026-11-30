/**
 * ҰБТ форматындағы тест жинағы (мұғалімнің өз құжатынан импортталған: 23 тақырып × 15 = 345 сұрақ).
 * Әр тақырыпта: 1–10 — бір дұрыс жауапты тест, 11–15 — мәнмәтіндік тапсырма (ортақ мәнмәтінмен).
 * Мұғалім өзгерткен банк LocalStorage-те ('ubt-bank') сақталады; түпнұсқа осы файлда қалады.
 */
import raw from './ubtTests.json';
import { readLS } from '../lib/storage';

export interface UbtQ { n: number; text: string; options: string[]; answer: number }
export interface UbtTopic { n: number; title: string; quarter: number; context: string; questions: UbtQ[] }
export interface UbtBank { title: string; topics: UbtTopic[] }

export const ORIGINAL_BANK = raw as UbtBank;
export const LETTERS = ['A', 'B', 'C', 'D', 'E'];
export const getBank = (): UbtBank => readLS<UbtBank | null>('ubt-bank', null) ?? ORIGINAL_BANK;

/** Тест тақырыптарының оқулық параграфтарымен байланысы */
export const BOOK_LINKS: Record<number, string[]> = {
  1: ['p1'], 2: ['p5'], 3: ['p8'], 4: ['p12'], 5: ['p15'], 6: ['p20'], 7: ['p24'], 8: ['p6', 'p7'], 9: ['p9'], 10: ['p13'],
  11: ['p16'], 12: ['p25'], 13: ['p10'], 14: ['p13'], 15: ['p17', 'p18'], 16: ['p22'], 17: ['p26', 'p27'], 18: ['p2', 'p3'],
  19: ['p11'], 20: ['p14'], 21: ['p19'], 22: ['p23'], 23: ['p28'],
};

/** Тұрақты кездейсоқ сандар (нұсқа нөмірі бойынша қайталанады) */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function shuffleWith<T>(arr: T[], r: () => number) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export interface TestItem { topicN: number; qn: number; text: string; options: string[]; answer: number; context?: string; contextId?: string }
export interface TestConfig {
  title: string; topics: number[]; mode: 'full' | 'random'; singleCount: number; contextCount: number;
  shuffleQuestions: boolean; shuffleOptions: boolean; variants: number; seed: number;
}

/** Нұсқа құрастыру: мәнмәтіндік блок (11–15) бөлінбей, бірге жүреді */
export function buildVariant(bank: UbtBank, cfg: TestConfig, v: number): TestItem[] {
  const r = rng(cfg.seed + v * 7919);
  const topics = bank.topics.filter((t) => cfg.topics.includes(t.n));
  const toItem = (t: UbtTopic, q: UbtQ, ctx: boolean): TestItem => {
    let options = q.options, answer = q.answer;
    if (cfg.shuffleOptions) {
      const order = shuffleWith([0, 1, 2, 3, 4].slice(0, q.options.length), r);
      options = order.map((i) => q.options[i]);
      answer = order.indexOf(q.answer);
    }
    return { topicN: t.n, qn: q.n, text: q.text, options, answer, context: ctx ? t.context : undefined, contextId: ctx ? `t${t.n}` : undefined };
  };
  let singles: TestItem[] = [], blocks: TestItem[][] = [];
  for (const t of topics) {
    singles.push(...t.questions.filter((q) => q.n <= 10).map((q) => toItem(t, q, false)));
    const cq = t.questions.filter((q) => q.n > 10);
    if (cq.length) blocks.push(cq.map((q) => toItem(t, q, true)));
  }
  if (cfg.mode === 'random') {
    singles = shuffleWith(singles, r).slice(0, cfg.singleCount);
    blocks = shuffleWith(blocks, r).slice(0, cfg.contextCount);
  } else if (cfg.shuffleQuestions) {
    singles = shuffleWith(singles, r);
    blocks = shuffleWith(blocks, r);
  }
  if (cfg.mode === 'random' && !cfg.shuffleQuestions) singles.sort((a, b) => a.topicN - b.topicN || a.qn - b.qn);
  return [...singles, ...blocks.flat()];
}
