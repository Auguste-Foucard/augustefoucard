// Ce que l'on voit est ce que l'on touche : chaque obstacle dessiné recouvre exactement sa zone de collision, sur tous les parcours.
import assert from 'node:assert/strict'; import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { buildSync } from 'esbuild'; import { chromium, log } from './e2e-lib.mjs';
const src = new URL('../src/', import.meta.url).pathname, dir = mkdtempSync(join(tmpdir(), 'murs-')); writeFileSync(join(dir, 'm.ts'), `
import { COURSES, course, TARGETS } from '${src}shared/courses.ts'; import { EVENTS } from '${src}shared/events.ts'; import { paintStatic } from '${src}client/render.ts'; import { compile, segDist2 } from '${src}shared/physics.ts'; import { inPoly, sizeOf } from '${src}shared/course.ts';
const K = 3; let W = 360, H = 640; const cv = () => { const e = document.createElement('canvas'); e.width = W * K; e.height = H * K; return e; }, shot = (c: any) => { const g = cv().getContext('2d', { willReadFrequently: true })!; paintStatic(g, c, { s: 1, ox: 0, oy: 0, w: W, h: H } as any, K, false); return g.getImageData(0, 0, W * K, H * K).data; };
(window as any).run = () => [...COURSES.map((c) => c.id), ...TARGETS, ...[...EVENTS.values()].flatMap((e) => e.courses)].map((id) => {
  const c: any = course(id); [W, H] = sizeOf(c); H += 40; const a = shot(c), b = shot({ ...c, solids: undefined, bars: undefined, bumps: undefined }), caps = (compile(c) as any).caps.slice(c.outline.length); let out = 0, hole = 0, at = '';
  // Une paroi pâle devant un nuage reste dessinée, même si elle s’en distingue peu : la moindre différence compte.
  // Distance signée au bord de l'obstacle le plus proche : négative à l'intérieur.
  for (let y = 0; y < H * K; y += 2) for (let x = 0; x < W * K; x += 2) { const X = (x + 0.5) / K, Y = (y + 0.5) / K; if (!inPoly(c.outline, X, Y) || !caps.length) continue; const i = (y * W * K + x) * 4, d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    const hard = d > 195; if (!hard && d > 2) continue; let q = 1e9; for (const k of caps) q = Math.min(q, Math.sqrt(segDist2(X, Y, k)) - k.r); if (c.solids?.some((s: any) => inPoly(s.p, X, Y))) q = -Math.abs(q);
    if (hard && q > out) { out = q; at = X.toFixed() + ',' + Y.toFixed(); } if (!hard && -q > hole) { hole = -q; at += ' creux ' + X.toFixed() + ',' + Y.toFixed(); } }
  return { id, out, hole, at };
});`); buildSync({ entryPoints: [join(dir, 'm.ts')], bundle: true, outfile: join(dir, 'm.js'), nodePaths: [new URL('../node_modules', import.meta.url).pathname], define: { __IMG__: '{}' } });
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => log('ERREUR', e.message)); await p.setContent('<body>'); await p.addScriptTag({ path: join(dir, 'm.js') }); const l = await p.evaluate(() => window.run()); await b.close();
l.sort((a, c) => c.out - a.out); log('plus grand débord', l.slice(0, 8).map((q) => `${q.id} ${q.out.toFixed(1)} (${q.at})`).join(' | ')); l.sort((a, c) => c.hole - a.hole); log('plus grand creux', l.slice(0, 8).map((q) => `${q.id} ${q.hole.toFixed(1)} (${q.at})`).join(' | '));
for (const q of l) { assert.ok(q.out <= 3.2, `${q.id} : dessin hors de la zone de collision, ${q.out} en ${q.at}`); assert.ok(q.hole <= 1.6, `${q.id} : collision invisible, ${q.hole} en ${q.at}`); } log('murs ok', l.length);
