/**
 * Ортаға тәуелді мүмкіндіктер:
 *  - файл жүктеу (браузерде <a download>, claude.ai артефактінде — `downloads` мүмкіндігі);
 *  - AI сұрауы (жергілікті серверде /api/ai — API кілті тек серверде ENV арқылы; артефактіде — `sample`).
 */

type ClaudeRuntime = { use: (name: string) => Promise<any> };
const claudeRt = (): ClaudeRuntime | undefined => (window as any).claude;

let downloadsP: Promise<any> | null = null;
let sampleP: Promise<any> | null = null;
const inArtifact = () => !!claudeRt()?.use;
export const isArtifact = inArtifact;

/** Басып шығару (claude.ai артефакт көрінісінде браузер оны бұғаттайды) */
export function printPage() {
  if (inArtifact()) {
    toast('Бұл көріністе басып шығару бұғатталған. PDF жүктеп алып, сол файлды басып шығарыңыз.', 'info');
    return;
  }
  window.print();
}

function getDownloads() {
  if (!downloadsP) downloadsP = inArtifact() ? claudeRt()!.use('downloads').catch(() => null) : Promise.resolve(null);
  return downloadsP;
}
function getSample() {
  if (!sampleP) sampleP = inArtifact() ? claudeRt()!.use('sample').catch(() => null) : Promise.resolve(null);
  return sampleP;
}

export function toast(text: string, kind: 'ok' | 'error' | 'info' = 'ok') {
  window.dispatchEvent(new CustomEvent('quqyqlab-toast', { detail: { kind, text } }));
}

export async function saveFile(filename: string, data: Blob): Promise<boolean> {
  try {
    const dl = await getDownloads();
    if (dl) {
      await dl.save({ filename, data });
      toast(`«${filename}» сақталды`);
      return true;
    }
    if (inArtifact()) {
      toast('Бұл көрініс файл жүктеуге рұқсат бермейді. Мәтінді «Көшіру» батырмасымен алыңыз.', 'error');
      return false;
    }
    const url = URL.createObjectURL(data);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast(`«${filename}» жүктелді`);
    return true;
  } catch (e: any) {
    if (e?.code === 'declined' || e?.code === 'cancelled') toast('Жүктеу тоқтатылды', 'info');
    else toast('Файлды сақтау кезінде қате шықты: ' + (e?.message || 'белгісіз қате'), 'error');
    return false;
  }
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Мәтін көшірілді');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand?.('copy');
    ta.remove();
    toast(ok ? 'Мәтін көшірілді' : 'Көшіру мүмкін болмады', ok ? 'ok' : 'error');
  }
}

export type AIStatus = 'checking' | 'artifact' | 'server' | 'none';

export async function detectAI(): Promise<AIStatus> {
  if (inArtifact()) return (await getSample()) ? 'artifact' : 'none';
  try {
    const r = await fetch('/api/ai/status');
    if (r.ok) {
      const j = await r.json();
      return j.configured ? 'server' : 'none';
    }
  } catch {
    /* сервер жоқ */
  }
  return 'none';
}

export interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

export async function askAI(system: string, messages: ChatMsg[], onText?: (t: string) => void): Promise<string> {
  const s = await getSample();
  if (s) {
    const input = [{ role: 'user' as const, content: `${system}\n\n---\nДиалог басталады.` }, { role: 'assistant' as const, content: 'Түсіндім. Сұрағыңызды күтемін.' }, ...messages];
    const res = await s(input, { cache: false, onText: onText ? ({ text }: { text: string }) => onText(text) : undefined });
    return res.text;
  }
  const r = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ system, messages }),
  });
  if (!r.ok) {
    const t = await r.text().catch(() => '');
    throw new Error(t || `Сервер қатесі: ${r.status}`);
  }
  const j = await r.json();
  onText?.(j.text);
  return j.text;
}
