// QŪQYQLAB TEACHER — шағын сервер:
//  1) /api/ai — AI әдіскерге арналған прокси (API кілті тек осы серверде, ENV арқылы);
//  2) өндірістік режимде dist/ қалтасын таратады.
// Іске қосу: npm run server   (алдын ала .env файлына ANTHROPIC_API_KEY жазыңыз)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
// .env файлын оқу (қосымша пакетсіз)
try {
  for (const line of fs.readFileSync(path.join(root, '.env'), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
} catch { /* .env жоқ */ }

const PORT = Number(process.env.PORT || 8787);
const KEY = process.env.ANTHROPIC_API_KEY || '';
const MODEL = process.env.AI_MODEL || 'claude-sonnet-5-5';
const DIST = path.join(root, 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

async function readBody(req) {
  let s = '';
  for await (const ch of req) { s += ch; if (s.length > 200_000) throw new Error('Сұраныс тым үлкен'); }
  return JSON.parse(s || '{}');
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/ai/status') return send(res, 200, { configured: !!KEY, model: MODEL });
  if (url.pathname === '/api/ai' && req.method === 'POST') {
    if (!KEY) return send(res, 503, 'ANTHROPIC_API_KEY орнатылмаған. .env файлын тексеріңіз.', 'text/plain; charset=utf-8');
    try {
      const { system, messages } = await readBody(req);
      if (!Array.isArray(messages) || !messages.length) return send(res, 400, 'messages бос', 'text/plain; charset=utf-8');
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: MODEL, max_tokens: 2000, system: String(system || '').slice(0, 20000), messages: messages.slice(-20) }),
      });
      const j = await r.json();
      if (!r.ok) return send(res, r.status, j?.error?.message || 'AI сервисінің қатесі', 'text/plain; charset=utf-8');
      return send(res, 200, { text: (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n') });
    } catch (e) {
      return send(res, 500, 'Сервер қатесі: ' + e.message, 'text/plain; charset=utf-8');
    }
  }
  // Статикалық файлдар (npm run build кейін)
  let file = path.normalize(path.join(DIST, decodeURIComponent(url.pathname)));
  if (!file.startsWith(DIST)) return send(res, 403, 'Тыйым салынған', 'text/plain');
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html');
  if (!fs.existsSync(file)) return send(res, 404, 'Алдымен `npm run build` орындаңыз', 'text/plain; charset=utf-8');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, () => console.log(`QŪQYQLAB сервері: http://localhost:${PORT}  (AI: ${KEY ? 'қосулы, ' + MODEL : 'кілт жоқ'})`));
