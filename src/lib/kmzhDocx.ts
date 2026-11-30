/**
 * ҚМЖ-ны бекітілген Word форматында құрастыру (build_kmzh.py үлгісінің браузерлік нұсқасы):
 * Letter беті, Times New Roman 12, кесте тақырыптары #D9EAF7, ескерту #FFF2CC.
 */
import {
  AlignmentType, BorderStyle, Document, HeightRule, Packer, PageBreak, Paragraph, ShadingType, Table, TableCell,
  TableLayoutType, TableRow, TextRun, WidthType,
} from 'docx';
import type { KExtras, KStage, WSBlock } from '../data/kmzhEngine';
import { saveFile } from './platform';
import { ensureExt } from './exporters';

const FONT = 'Times New Roman';
const SIZE = 24; // half-points = 12 pt
const HEAD = 'D9EAF7';
const NOTE = 'FFF2CC';
const TITLE = '1F3A8A';
const PAGE_W = 10540;
export const BOLD_LABELS = ['Күтілетін жауап', 'Күтілетін жауаптар', 'Дескриптор', 'Дескрипторлар', 'Дағды', 'Құндылық', 'Бағалау критерийі',
  'Тапсырма', 'Жауап кілті', 'Ойын ережесі', 'Сұрақтар', 'Сұрақ', 'Мәтін', 'Жағдаят', 'Жұмыс барысы', 'Тапсырма мақсаты',
  'Ықтимал жауап', 'Тірек сөздер', 'Картамен жұмыс', 'Нәтиже'];

export interface KmzhInfo {
  mektep: string; pedagog: string; kuni: string; synyp: string; bolim: string; takyryp: string;
  oquMaqsattary: string[]; sabaqMaqsaty: string[];
}

const run = (text: string, o: { bold?: boolean; italic?: boolean; size?: number; color?: string } = {}) =>
  new TextRun({ text, bold: o.bold, italics: o.italic, size: o.size ?? SIZE, font: FONT, color: o.color, language: { value: 'kk-KZ' } });

/** Жолды форматтау: «## » — толық қалың; белгілі белгі (Дағды:, Құндылық: т.б.) — қалың */
export function lineRuns(line: string, size = SIZE): TextRun[] {
  if (line.startsWith('## ')) return [run(line.slice(3), { bold: true, size })];
  if (line.startsWith('_ ')) return [run(line.slice(2), { italic: true, size })];
  const colon = line.indexOf(':');
  if (colon > 0 && colon <= 45 && BOLD_LABELS.includes(line.slice(0, colon).split(' (')[0])) {
    return [run(line.slice(0, colon + 1), { bold: true, size }), run(line.slice(colon + 1), { size })];
  }
  return [run(line, { size })];
}

const P = (children: TextRun[], o: { center?: boolean; after?: number; before?: number } = {}) =>
  new Paragraph({ children, alignment: o.center ? AlignmentType.CENTER : undefined, spacing: { after: o.after ?? 40, before: o.before ?? 0, line: 240 } });

const border = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
function cell(lines: string[] | string, w: number, o: { bold?: boolean; fill?: string; center?: boolean; span?: number } = {}) {
  const arr = (Array.isArray(lines) ? lines : lines.split('\n'));
  return new TableCell({
    width: { size: w, type: WidthType.DXA }, columnSpan: o.span,
    borders: { top: border, bottom: border, left: border, right: border },
    shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: (arr.length ? arr : ['']).map((l) => P(o.bold ? [run(l, { bold: true })] : lineRuns(l), { center: o.center })),
  });
}
function table(rows: TableCell[][], widths: number[], heights?: (number | undefined)[]) {
  return new Table({
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: widths, layout: TableLayoutType.FIXED, alignment: AlignmentType.CENTER,
    rows: rows.map((r, i) => new TableRow({ children: r, height: heights?.[i] ? { value: heights[i]!, rule: HeightRule.ATLEAST } : undefined })),
  });
}
const heading = (text: string, o: { size?: number; color?: string | null; center?: boolean; before?: number } = {}) =>
  P([run(text, { bold: true, size: (o.size ?? 14) * 2, color: o.color === null ? undefined : o.color ?? TITLE })], { center: o.center ?? true, before: (o.before ?? 6) * 20, after: 80 });
const para = (text: string, o: { bold?: boolean; italic?: boolean; size?: number; center?: boolean } = {}) =>
  P([run(text, { bold: o.bold, italic: o.italic, size: o.size ? o.size * 2 : SIZE })], { center: o.center, after: 60 });
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

function blocks(out: (Paragraph | Table)[], bl: WSBlock[], headerRow = false) {
  for (const b of bl) {
    if (b.h) out.push(P([run(b.h, { bold: true })], { before: 160, after: 60 }));
    for (const l of b.lines ?? []) out.push(para(l));
    if (b.table) {
      const n = b.table[0].length;
      const w = b.w ?? Array(n).fill(Math.floor(PAGE_W / n));
      const hdr = headerRow || b.header;
      out.push(table(b.table.map((r, i) => r.map((v, j) => cell(v, w[j], { bold: hdr && i === 0, fill: hdr && i === 0 ? HEAD : undefined }))), w, b.table.map((_, i) => (i > 0 ? b.minh : undefined))));
    }
    if (b.cut) out.push(para('✂ Карточкаларды үзік сызық бойымен қиып ал.', { italic: true, size: 10 }));
    for (let i = 0; i < (b.answerLines ?? 0); i++) out.push(para('_'.repeat(86)));
    if (b.ballLine) out.push(para('Балл: ______'));
  }
}
const selfCheck = (out: (Paragraph | Table)[]) => {
  out.push(para('Өзімді бағалаймын', { bold: true }));
  out.push(para('□ Бәрін өзім орындадым        □ Аздап көмек керек болды        □ Көп көмек керек болды'));
};

export function stageCols(s: KStage): [string[], string[], string[], string[], string[]] {
  const k = [s.title];
  if (s.method) k.push(s.method);
  k.push(`(${s.minutes} минут)`);
  const ped = s.teacher.split('\n').filter((x) => x.trim());
  if (s.ebqq) ped.push('ЕБҚҚ оқушысына бейімделген тапсырмалар беріледі.');
  if (s.skill) ped.push('Дағды: ' + s.skill);
  if (s.value) ped.push('Құндылық: ' + s.value);
  const sp = (x: string) => x.split('\n').filter((y) => y.trim());
  return [k, ped, sp(s.students), sp(s.assessment), sp(s.resources)];
}

export async function exportKmzhDocx(filename: string, info: KmzhInfo, stages: KStage[], ex: KExtras) {
  const out: (Paragraph | Table)[] = [];
  out.push(heading('ҚЫСҚА МЕРЗІМДІ (САБАҚ) ЖОСПАРЫ', { before: 0 }));
  out.push(para('Білім беру ұйымы: ' + (info.mektep || '__________________________________________')));
  const rows: [string, string[]][] = [
    ['Бөлім', [info.bolim]],
    ['Педагогтің тегі, аты, әкесінің аты (болған жағдайда)', [info.pedagog || '______________________________']],
    ['Күні', [info.kuni || '________________________']],
    ['Сынып: ' + info.synyp, ['Қатысушылар саны: ______     Қатыспағандар саны: ______']],
    ['Сабақтың тақырыбы', [info.takyryp]],
    ['Оқу бағдарламасына сәйкес оқу мақсаттары', info.oquMaqsattary.length ? info.oquMaqsattary : ['']],
    ['Сабақтың мақсаты', info.sabaqMaqsaty],
  ];
  out.push(table(rows.map(([k, v]) => [cell(k, 3000, { bold: true, fill: HEAD }), cell(v, PAGE_W - 3000)]), [3000, PAGE_W - 3000]));

  out.push(heading('Сабақтың барысы', { size: 12, color: null, center: false, before: 8 }));
  const W = [1650, 3650, 2500, 1450, 1290];
  out.push(table([
    ['Сабақ кезеңі / уақыт', 'Педагогтің әрекеті', 'Оқушының әрекеті', 'Бағалау', 'Ресурстар'].map((h, i) => cell(h, W[i], { bold: true, fill: HEAD, center: true })),
    ...stages.map((s) => { const c = stageCols(s); return [cell(c[0], W[0], { bold: true }), ...c.slice(1).map((v, i) => cell(v, W[i + 1]))]; }),
  ], W));

  // ЕБҚҚ
  out.push(heading('ЕБҚҚ оқушысына бейімделген тапсырмалар', { size: 12, before: 10 }));
  const EW = [1900, 4300, 2700, PAGE_W - 8900];
  out.push(table([
    ['Сабақ кезеңі', 'ЕБҚҚ оқушысына бейімделген тапсырма', 'Дескриптор', 'Бағалау'].map((h, i) => cell(h, EW[i], { bold: true, fill: HEAD, center: true })),
    ...ex.ebqq.map((t) => [cell(t.kezen, EW[0], { bold: true }), cell(t.tapsyrma, EW[1]), cell(t.deskriptor, EW[2]), cell(t.ball, EW[3])]),
    [cell('Барлығы', EW[0], { bold: true }), cell('', EW[1]), cell('', EW[2]), cell(ex.ebqqTotal, EW[3], { bold: true })],
  ], EW));
  out.push(table([[cell('Ескерту: ' + ex.ebqqNote, PAGE_W, { fill: NOTE })]], [PAGE_W]));
  out.push(heading('Мұғалімге арналған жауаптар (ЕБҚҚ)', { size: 12, before: 10 }));
  out.push(table([[cell('Тапсырма', 3200, { bold: true, fill: HEAD }), cell('Жауабы', PAGE_W - 3200, { bold: true, fill: HEAD })],
    ...ex.ebqqAnswers.map(([a, b]) => [cell(a, 3200), cell(b, PAGE_W - 3200)])], [3200, PAGE_W - 3200]));

  // ЕБҚҚ жұмыс парағы
  out.push(pageBreak());
  out.push(heading('ЕБҚҚ ОҚУШЫСЫНА АРНАЛҒАН ЖҰМЫС ПАРАҒЫ', { size: 13, before: 0 }));
  out.push(para(info.takyryp, { bold: true, center: true }));
  out.push(para(`Аты-жөні: ______________________________   Сынып: ${info.synyp} «___»   Күні: ____________`));
  blocks(out, ex.worksheet);
  selfCheck(out);
  out.push(para(`Жинаған балым: ______ / ${ex.worksheetMax}`, { bold: true }));
  out.push(heading('Мұғалімге арналған жауаптар', { size: 12, before: 12 }));
  for (const l of ex.teacherAnswers) out.push(para(l));

  // Барлық тапсырмалардың жұмыс парақтары
  for (const sh of ex.sheets) {
    out.push(pageBreak());
    out.push(heading(sh.title, { size: 13, before: 0 }));
    out.push(para(info.takyryp, { bold: true, center: true }));
    out.push(para(sh.who ?? `Аты-жөні: ______________________________   Сынып: ${info.synyp} «___»   Күні: ____________`));
    blocks(out, sh.blocks, true);
    if (sh.selfCheck) selfCheck(out);
    if (sh.max) out.push(para(`Жинаған балым: ______ / ${sh.max}`, { bold: true }));
  }

  const doc = new Document({
    styles: { default: { document: { run: { font: FONT, size: SIZE } } } },
    sections: [{ properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 850, bottom: 850, left: 850, right: 850 } } }, children: out }],
  });
  return saveFile(ensureExt(filename, 'docx'), await Packer.toBlob(doc));
}
