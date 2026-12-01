// Rend la démo musicale avec le moteur du jeu (OfflineAudioContext dans Chromium headless).
// Usage : node scripts/tcja/render-demo.mjs <sortie.wav> [état]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(require('node:child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('public/play/tout-ce-que-javais');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;
const out = process.argv[2] || 'demo.wav';
const state = process.argv[3];
const extra = process.argv[4] || '';
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ acceptDownloads: true });
page.on('console', (m) => console.log('[page]', m.text()));
const dl = page.waitForEvent('download', { timeout: 590000 });
await page.goto(`http://localhost:${port}/tools/render-demo.html${state ? '?state=' + state + extra : ''}`);
const errCheck = setInterval(async () => {
  const e = await page.evaluate(() => window.__error).catch(() => null);
  if (e) { console.error(e); process.exit(1); }
}, 1000);
const d = await dl;
await d.saveAs(out);
console.log('markers', JSON.stringify(await page.evaluate(() => window.__markers)));
clearInterval(errCheck);
await browser.close();
server.close();
console.log('écrit', out);
