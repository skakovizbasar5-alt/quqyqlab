import { toCanvas } from 'html-to-image';
import { PDFDocument } from 'pdf-lib';
import {
  AlignmentType, BorderStyle, Document, HeadingLevel, Packer, PageBreak, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType,
} from 'docx';
import { saveFile } from './platform';

// ---------------- DOCX ----------------
export type DocBlock =
  | { kind: 'title'; text: string }
  | { kind: 'h'; text: string }
  | { kind: 'p'; text: string; bold?: boolean; italic?: boolean }
  | { kind: 'list'; items: string[]; ordered?: boolean }
  | { kind: 'table'; head: string[]; rows: string[][]; widths?: number[] }
  | { kind: 'pagebreak' }
  | { kind: 'box'; text: string };

const FONT = 'Times New Roman';
const border = { style: BorderStyle.SINGLE, size: 4, color: '7A8699' };

function runs(text: string, opts: { bold?: boolean; italic?: boolean; size?: number } = {}) {
  return text.split('\n').map((line, i) => new TextRun({ text: line, break: i ? 1 : 0, font: FONT, size: opts.size ?? 24, bold: opts.bold, italics: opts.italic }));
}

export async function exportDocx(filename: string, blocks: DocBlock[], landscape = false) {
  const children: (Paragraph | Table)[] = [];
  for (const b of blocks) {
    if (b.kind === 'title')
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: runs(b.text, { bold: true, size: 30 }) }));
    else if (b.kind === 'h')
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 120 }, children: runs(b.text, { bold: true, size: 26 }) }));
    else if (b.kind === 'p')
      children.push(new Paragraph({ spacing: { after: 100 }, children: runs(b.text, { bold: b.bold, italic: b.italic }) }));
    else if (b.kind === 'pagebreak') children.push(new Paragraph({ children: [new PageBreak()] }));
    else if (b.kind === 'box') children.push(new Table({ width: { size: landscape ? 14500 : 9600, type: WidthType.DXA }, rows: [new TableRow({ children: [new TableCell({ borders: { top: border, bottom: border, left: border, right: border }, shading: { fill: 'F2F5FB', type: ShadingType.CLEAR, color: 'auto' }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: runs(b.text, { italic: true }) })] })] })] }), new Paragraph({ children: [] }));
    else if (b.kind === 'list')
      b.items.forEach((it, i) =>
        children.push(new Paragraph({ spacing: { after: 60 }, indent: { left: 360 }, children: runs(`${b.ordered ? `${i + 1}. ` : '• '}${it}`) })),
      );
    else if (b.kind === 'table') {
      const cols = b.head.length;
      const total = landscape ? 14500 : 9600;
      const widths = b.widths ?? Array(cols).fill(Math.floor(total / cols));
      const mk = (cells: string[], head = false) =>
        new TableRow({
          tableHeader: head,
          children: cells.map(
            (c, i) =>
              new TableCell({
                width: { size: widths[i], type: WidthType.DXA },
                borders: { top: border, bottom: border, left: border, right: border },
                shading: head ? { fill: 'E8EDF5' } : undefined,
                margins: { top: 60, bottom: 60, left: 90, right: 90 },
                children: [new Paragraph({ children: runs(c ?? '', { bold: head, size: 22 }) })],
              }),
          ),
        });
      children.push(new Table({ width: { size: total, type: WidthType.DXA }, rows: [mk(b.head, true), ...b.rows.map((r) => mk(r))] }));
      children.push(new Paragraph({ children: [] }));
    }
  }
  const doc = new Document({
    styles: { default: { document: { run: { font: FONT, size: 24 } } } },
    sections: [
      {
        properties: {
          page: {
            size: landscape ? { width: 16838, height: 11906, orientation: 'landscape' as any } : { width: 11906, height: 16838 },
            margin: { top: 1000, bottom: 1000, left: 1100, right: 900 },
          },
        },
        children,
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  return saveFile(ensureExt(filename, 'docx'), blob);
}

// ---------------- PNG / PDF ----------------
export function ensureExt(name: string, ext: string) {
  const clean = name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'material';
  return clean.toLowerCase().endsWith('.' + ext) ? clean : `${clean}.${ext}`;
}

async function nodeCanvas(node: HTMLElement, pixelRatio = 2) {
  return toCanvas(node, {
    pixelRatio,
    backgroundColor: '#ffffff',
    skipFonts: true,
    cacheBust: false,
    filter: (n) => !(n instanceof HTMLElement && n.dataset.noexport === 'true'),
  });
}

const canvasBlob = (c: HTMLCanvasElement, type = 'image/png', q?: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Суретті құру мүмкін болмады'))), type, q));

export async function exportNodePng(node: HTMLElement, filename: string) {
  const c = await nodeCanvas(node);
  return saveFile(ensureExt(filename, 'png'), await canvasBlob(c));
}

const PAGE: Record<'A4' | 'A3', [number, number]> = { A4: [595.28, 841.89], A3: [841.89, 1190.55] };

/** Канвасты A4/A3 беттерге бөліп, PDF құрады. */
export async function canvasToPdf(c: HTMLCanvasElement, opts: { page?: 'A4' | 'A3'; fit?: boolean; landscape?: boolean } = {}) {
  const pdf = await PDFDocument.create();
  let [pw, ph] = PAGE[opts.page ?? 'A4'];
  if (opts.landscape) [pw, ph] = [ph, pw];
  const margin = 28;
  const usableW = pw - margin * 2;
  const usableH = ph - margin * 2;
  if (opts.fit) {
    const png = await pdf.embedPng(await (await canvasBlob(c)).arrayBuffer());
    const s = Math.min(usableW / c.width, usableH / c.height);
    const w = c.width * s, h = c.height * s;
    const page = pdf.addPage([pw, ph]);
    page.drawImage(png, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
  } else {
    const scale = usableW / c.width;
    const sliceH = Math.floor(usableH / scale);
    for (let y = 0; y < c.height; y += sliceH) {
      const h = Math.min(sliceH, c.height - y);
      const part = document.createElement('canvas');
      part.width = c.width;
      part.height = h;
      const ctx = part.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, part.width, h);
      ctx.drawImage(c, 0, y, c.width, h, 0, 0, c.width, h);
      const img = await pdf.embedJpg(await (await canvasBlob(part, 'image/jpeg', 0.92)).arrayBuffer());
      const page = pdf.addPage([pw, ph]);
      page.drawImage(img, { x: margin, y: ph - margin - h * scale, width: usableW, height: h * scale });
    }
  }
  return new Blob([(await pdf.save()) as BlobPart], { type: 'application/pdf' });
}

export async function exportNodePdf(node: HTMLElement, filename: string, opts: { page?: 'A4' | 'A3'; fit?: boolean; landscape?: boolean } = {}) {
  const c = await nodeCanvas(node);
  return saveFile(ensureExt(filename, 'pdf'), await canvasToPdf(c, opts));
}
