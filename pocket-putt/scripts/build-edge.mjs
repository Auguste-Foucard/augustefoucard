// Version Supabase du jeu. `node scripts/build-edge.mjs` écrit la fonction (edge/server.js) et la page (../public/<slug>/).
// Avec --local, la page vise le banc d'essai de test/edge-local.mjs et sort dans dist-edge/.
import esbuild from 'esbuild'; import { builtinModules } from 'node:module'; import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
execFileSync('node', ['scripts/prets.mjs', '--check'], { stdio: 'inherit' }); // départs et flèches précalculés à jour
const local = process.argv.includes('--local'), c = JSON.parse(readFileSync('edge/config.json'));
if (local) Object.assign(c, { fn: '/fn', rt: '/rt' });
else { // Chaque version publiée a sa note en français : un jeu modifié sans nouvelle note (src/shared/news.ts) n'est pas construit.
  const { createHash } = await import('node:crypto'), { readdirSync, existsSync } = await import('node:fs'), h = createHash('sha256'), v = /v: '([\d.]+)'/.exec(readFileSync('src/shared/news.ts', 'utf8'))[1], F = 'edge/version.json', old = existsSync(F) ? JSON.parse(readFileSync(F)) : {};
  for (const d of ['src', 'static']) for (const f of readdirSync(d, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => x.parentPath + '/' + x.name).sort()) h.update(f).update(readFileSync(f));
  const sum = h.digest('hex'); if (old.v === v && old.sum !== sum && !process.argv.includes('--meme-version')) { console.error(`Le jeu a changé depuis la version ${v} : ajoute d'abord sa note dans src/shared/news.ts.`); process.exit(1); } writeFileSync(F, JSON.stringify({ v, sum }) + '\n');
}
execFileSync('node', ['scripts/build.mjs'], { stdio: 'inherit', env: { ...process.env, EDGE: JSON.stringify({ fn: c.fn, rt: c.rt, key: c.key }) } });
const out = local ? 'dist-edge' : '../public/' + c.slug; rmSync(out, { recursive: true, force: true }); cpSync('dist-edge-tmp', out, { recursive: true }); rmSync('dist-edge-tmp', { recursive: true });

const r = await esbuild.build({
  entryPoints: ['src/server/edge.ts'], bundle: true, minify: true, format: 'esm', platform: 'node', target: 'es2022', write: false, loader: { '.wasm': 'binary' },
  banner: { js: "import{createRequire as __cr}from'node:module';import process from'node:process';import{Buffer}from'node:buffer';import{setImmediate,clearImmediate}from'node:timers';const require=__cr('file:///x.js'),__filename='/x.js',__dirname='/';" },
  plugins: [{ name: 'node', setup(b) { b.onResolve({ filter: /^[a-z_/]+$/ }, (a) => (builtinModules.includes(a.path) ? { path: 'node:' + a.path, external: true } : undefined)); } }, { name: 'do', setup(b) { b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'do', namespace: 'do' })); b.onLoad({ filter: /.*/, namespace: 'do' }, () => ({ contents: 'export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}' })); } }],
});
writeFileSync('edge/server.js', r.outputFiles[0].contents); console.log(`fonction : ${(r.outputFiles[0].contents.length / 1024).toFixed(0)} Ko, page : ${out}`);
