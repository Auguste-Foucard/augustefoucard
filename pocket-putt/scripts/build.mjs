import esbuild from 'esbuild';
import { readdirSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
// EDGE : variante hébergée sur Supabase (voir build-edge.mjs), avec un autre transport réseau.
const E = process.env.EDGE ? JSON.parse(process.env.EDGE) : null, D = E ? 'dist-edge-tmp' : 'dist', h = (b) => createHash('sha256').update(b).digest('hex').slice(0, 10);
rmSync(D, { recursive: true, force: true }); mkdirSync(D + '/assets', { recursive: true });
const IMG = Object.fromEntries(['balls', 'aura', 'roll', 'crest', 'chests', 'fins', 'rangs'].map((k) => { const b = readFileSync(`static/img/${k}.webp`), n = `assets/${k}-${h(b)}.webp`; writeFileSync(`${D}/${n}`, b); return [k, n]; }));
// Dessins d'une seule balle et de son paquet : hors du cache d'installation, chargés seulement quand on les voit
const RARE = Object.fromEntries(['reine', 'cadeau', 'tresor'].map((k) => { const b = readFileSync(`static/img/${k}.webp`), n = `assets/${k}-${h(b)}.webp`; writeFileSync(`${D}/${n}`, b); return [k, n]; }));
// Grands emblèmes, cadres et boutons des rangs : chacun n'est chargé que quand il s'affiche
const RANGS = Object.fromEntries(['e', 'x', 'f', 'b'].map((k) => [k, Array.from({ length: 22 }, (_, t) => { const p = `static/img/rangs/${k}${t}.webp`; if (!existsSync(p)) return null; const b = readFileSync(p), n = `assets/r${k}${t}-${h(b)}.webp`; writeFileSync(`${D}/${n}`, b); return n; })]));
// Balles en haute définition : une image par balle, chargée seulement quand on ouvre sa fiche
const HD = Object.fromEntries((existsSync('static/img/hd') ? readdirSync('static/img/hd') : []).filter((f) => f.endsWith('.webp')).map((f) => { const b = readFileSync('static/img/hd/' + f), k = f.slice(0, -5), n = `assets/h${k}-${h(b)}.webp`; writeFileSync(`${D}/${n}`, b); return [k, n]; }));
const MUS = (() => { const b = readFileSync('static/son/musique.mp3'), n = `assets/musique-${h(b)}.mp3`; writeFileSync(`${D}/${n}`, b); return n; })(), JEU = ['chant', 'greens', 'nord', 'sables'].map((k) => { const b = readFileSync(`static/son/partie-${k}.mp3`), n = `assets/${k}-${h(b)}.mp3`; writeFileSync(`${D}/${n}`, b); return n; }); // hors du cache d'installation : chargée après le premier toucher
const js = (await esbuild.build({ entryPoints: ['src/client/main.ts'], bundle: true, minify: true, format: 'esm', target: ['es2021', 'safari16'], write: false, define: { __IMG__: JSON.stringify({ ...IMG, ...RARE }), __HD__: JSON.stringify(HD), __RANGS__: JSON.stringify(RANGS), __MUSIC__: JSON.stringify(MUS), __JEU__: JSON.stringify(JEU), ...(E ? { __EDGE__: JSON.stringify(E) } : {}) }, ...(E ? { plugins: [{ name: 'net', setup(b) { b.onResolve({ filter: /\/net\.ts$/ }, () => ({ path: process.cwd() + '/src/client/net-edge.ts' })); } }] } : {}) })).outputFiles[0].contents;
let css = readFileSync('src/client/style.css', 'utf8'); const files = ['./', ...Object.values(IMG).map((n) => './' + n)];
for (const [k, p] of [['kanit.woff2', '@fontsource/kanit/files/kanit-latin-900-italic.woff2'], ['nunito.woff2', '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2']]) { const b = readFileSync('node_modules/' + p), n = k.replace('.', `-${h(b)}.`); writeFileSync(`${D}/assets/${n}`, b); css = css.replace(k, n); files.push('./assets/' + n); }
css = (await esbuild.transform(css, { loader: 'css', minify: true })).code;
const J = `assets/app-${h(js)}.js`, C = `assets/app-${h(css)}.css`; writeFileSync(`${D}/${J}`, js); writeFileSync(`${D}/${C}`, css); files.push('./' + J, './' + C);
writeFileSync(D + '/index.html', readFileSync('static/index.html', 'utf8').replace('<meta charset="utf-8">', (m) => m + (E ? `\n<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'${E.fn[0] === '/' ? '' : ` ${new URL(E.fn).origin} ${new URL(E.rt).origin}`}; base-uri 'none'; form-action 'self'">` : '')).replace('__JS__', J).replace('__CSS__', C));
writeFileSync(D + '/sw.js', readFileSync('static/sw.js', 'utf8').replace('__VERSION__', h(J + C)).replace('__FILES__', JSON.stringify(files)));
cpSync('static/boutique', D + '/boutique', { recursive: true }); // adresses fixes : Stripe les affiche sur sa page de paiement
cpSync('static/manifest.webmanifest', D + '/manifest.webmanifest'); if (existsSync('static/icons')) cpSync('static/icons', D + '/icons', { recursive: true });
console.log(`dist : ${(js.length / 1024).toFixed(0)} Ko de JS, ${(css.length / 1024).toFixed(0)} Ko de CSS`);
