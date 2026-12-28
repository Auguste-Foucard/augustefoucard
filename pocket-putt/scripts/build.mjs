import esbuild from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const D = 'dist', h = (b) => createHash('sha256').update(b).digest('hex').slice(0, 10);
rmSync(D, { recursive: true, force: true }); mkdirSync(D + '/assets', { recursive: true });
const js = (await esbuild.build({ entryPoints: ['src/client/main.ts'], bundle: true, minify: true, format: 'esm', target: ['es2021', 'safari16'], write: false })).outputFiles[0].contents;
let css = readFileSync('src/client/style.css', 'utf8'); const files = ['./'];
for (const [k, p] of [['lilita.woff2', '@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2'], ['nunito.woff2', '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2']]) { const b = readFileSync('node_modules/' + p), n = k.replace('.', `-${h(b)}.`); writeFileSync(`${D}/assets/${n}`, b); css = css.replace(k, n); files.push('./assets/' + n); }
css = (await esbuild.transform(css, { loader: 'css', minify: true })).code;
const J = `assets/app-${h(js)}.js`, C = `assets/app-${h(css)}.css`; writeFileSync(`${D}/${J}`, js); writeFileSync(`${D}/${C}`, css); files.push('./' + J, './' + C);
writeFileSync(D + '/index.html', readFileSync('static/index.html', 'utf8').replace('__JS__', J).replace('__CSS__', C));
writeFileSync(D + '/sw.js', readFileSync('static/sw.js', 'utf8').replace('__VERSION__', h(J + C)).replace('__FILES__', JSON.stringify(files)));
cpSync('static/manifest.webmanifest', D + '/manifest.webmanifest'); if (existsSync('static/icons')) cpSync('static/icons', D + '/icons', { recursive: true });
console.log(`dist : ${(js.length / 1024).toFixed(0)} Ko de JS, ${(css.length / 1024).toFixed(0)} Ko de CSS`);
