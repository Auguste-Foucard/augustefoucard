// Version Supabase du jeu. `node scripts/build-edge.mjs` écrit la fonction (edge/server.js) et la page (../public/<slug>/).
// Avec --local, la page vise le banc d'essai de test/edge-local.mjs et sort dans dist-edge/.
import esbuild from 'esbuild'; import { builtinModules } from 'node:module'; import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const local = process.argv.includes('--local'), c = JSON.parse(readFileSync('edge/config.json'));
if (local) Object.assign(c, { fn: '/fn', rt: '/rt' });
execFileSync('node', ['scripts/build.mjs'], { stdio: 'inherit', env: { ...process.env, EDGE: JSON.stringify({ fn: c.fn, rt: c.rt, key: c.key }) } });
const out = local ? 'dist-edge' : '../public/' + c.slug; rmSync(out, { recursive: true, force: true }); cpSync('dist-edge-tmp', out, { recursive: true }); rmSync('dist-edge-tmp', { recursive: true });

const r = await esbuild.build({
  entryPoints: ['src/server/edge.ts'], bundle: true, minify: true, format: 'esm', platform: 'node', target: 'es2022', write: false, loader: { '.wasm': 'binary' },
  banner: { js: "import{createRequire as __cr}from'node:module';import process from'node:process';import{Buffer}from'node:buffer';import{setImmediate,clearImmediate}from'node:timers';const require=__cr('file:///x.js'),__filename='/x.js',__dirname='/';" },
  plugins: [{ name: 'node', setup(b) { b.onResolve({ filter: /^[a-z_/]+$/ }, (a) => (builtinModules.includes(a.path) ? { path: 'node:' + a.path, external: true } : undefined)); } }, { name: 'do', setup(b) { b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'do', namespace: 'do' })); b.onLoad({ filter: /.*/, namespace: 'do' }, () => ({ contents: 'export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}' })); } }],
});
writeFileSync('edge/server.js', r.outputFiles[0].contents); console.log(`fonction : ${(r.outputFiles[0].contents.length / 1024).toFixed(0)} Ko, page : ${out}`);
