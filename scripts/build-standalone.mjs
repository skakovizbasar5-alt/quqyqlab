// Офлайн жинау: esbuild (React/TS) + Tailwind v4 compile API -> dist-standalone/index.html (бір файл)
import { build } from 'esbuild';
import { compile } from 'tailwindcss';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const twDir = path.dirname(require.resolve('tailwindcss/package.json'));

async function walk(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (/\.(tsx?|html)$/.test(e.name)) out.push(p);
  }
  return out;
}

const inputCss = await fs.readFile(path.join(root, 'src/index.css'), 'utf8');
const compiler = await compile(inputCss, {
  base: root,
  loadStylesheet: async (id, base) => {
    let file = id === 'tailwindcss' ? path.join(twDir, 'index.css') : id.startsWith('tailwindcss/') ? path.join(twDir, id.slice(12)) : path.resolve(base, id);
    if (!file.endsWith('.css')) file += '.css';
    return { path: file, base: path.dirname(file), content: await fs.readFile(file, 'utf8') };
  },
});
const candidates = new Set();
for (const f of [...(await walk(path.join(root, 'src'))), path.join(root, 'index.html')]) {
  const txt = await fs.readFile(f, 'utf8');
  for (const m of txt.matchAll(/[A-Za-z0-9_\-:\[\]\/.#%()!,'=@&>*+~]+/g)) candidates.add(m[0].replace(/^['"`]|['"`]$/g, ''));
}
const css = compiler.build([...candidates]);

const res = await build({
  entryPoints: [path.join(root, 'src/main.tsx')],
  bundle: true, minify: true, write: false, format: 'iife', target: 'es2020',
  jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env.DEV': 'false' },
  loader: { '.ts': 'ts', '.tsx': 'tsx', '.css': 'empty' }, legalComments: 'none',
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
let html = await fs.readFile(path.join(root, 'index.html'), 'utf8');
html = html.replace(`<script type="module" src="/src/main.tsx"></script>`, () => `<style>${css}</style>\n<script>${js}</script>`);
await fs.mkdir(path.join(root, 'dist-standalone'), { recursive: true });
await fs.writeFile(path.join(root, 'dist-standalone/index.html'), html);
console.log('OK', (html.length / 1024).toFixed(0), 'KB, css', (css.length / 1024).toFixed(0), 'KB');
