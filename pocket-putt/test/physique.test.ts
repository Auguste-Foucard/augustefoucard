import assert from 'node:assert/strict'; import { test } from 'node:test';
import { compile, HZ, segDist2, simulate, speedOf, type Params } from '../src/shared/physics.ts'; import type { Course } from '../src/shared/course.ts'; import { course } from '../src/shared/courses.ts';
const P: Params = { vmax: 1000, aim: 20, capture: 385, brake: 1, bounce: 0.044, resist: 0.856, grip: 1 };
const lab = (o: Partial<Course> = {}): Course => ({ id: 'essai-' + Math.random(), name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 540], hole: [20, 20], ...o } as Course);
const go = (c: Course, x: number, y: number, dx: number, dy: number, mods = 0) => { const r = simulate(compile(c), x, y, { tick: 0, dx, dy, mods }, P, { record: true }), at = (n: number) => [r.path[2 * n], r.path[2 * n + 1]], v = (n: number) => { const [a, b] = [at(n - 1), at(n)]; return [(b[0] - a[0]) * HZ, (b[1] - a[1]) * HZ]; }; return { r, v }; };
const len = (v: number[]) => Math.hypot(v[0], v[1]);

test('téléporteur : seule la place change, jamais la vitesse ni l’angle', () => {
  const c = lab({ portals: [{ a: [100, 420], b: [240, 200], twoWay: true }] });
  for (const [dx, dy] of [[300, -300], [-300, -300], [0, -500], [420, -180], [-150, -420]]) {
    const { r, v } = go(c, 100 - dx * 0.2, 420 - dy * 0.2, dx, dy), e = r.events.filter((q) => q.k === 'portal'); assert.equal(e.length, 2, 'un seul passage, sans retour immédiat'); const n = e[0].t;
    const a = v(n - 1), b = v(n + 3); assert.ok(Math.abs(Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])) < 1e-6, 'même angle'); assert.ok(len(b) / len(a) > 0.93 && len(b) < len(a), 'même élan, au roulement près');
    assert.ok(Math.hypot(e[1].x - e[0].x - 140, e[1].y - e[0].y + 220) < 1e-9, 'elle ressort au même endroit de l’anneau');
  }
  const back = go(c, 240, 260, 0, -300); assert.equal(back.r.events.filter((q) => q.k === 'portal').length, 2); assert.ok(back.r.x < 130, 'l’autre sens marche aussi');
  const inside = go(c, 100, 420, 0, -200); assert.equal(inside.r.events.filter((q) => q.k === 'portal').length, 0, 'une balle posée dedans n’est pas reprise tant qu’elle n’en est pas sortie');
  for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.283, { r } = go(c, 180, 320, Math.cos(a) * 900, Math.sin(a) * 900); assert.ok(r.stopped && r.events.filter((q) => q.k === 'portal').length < 12); }
});
test('rebond : l’angle de sortie suit l’angle d’arrivée, sur un mur droit comme sur une paroi courbe', () => {
  for (const m of ['wood', 'rail'] as const) for (const deg of [15, 30, 45, 60, 80]) { const a = (deg * Math.PI) / 180, c = lab({ edge: m }), { r, v } = go(c, 180, 300, Math.sin(a) * 700, -Math.cos(a) * 700), n = r.events.find((e) => e.k === 'wall')!.t, i = v(n - 1), o = v(n + 2), side = r.events.find((e) => e.k === 'wall')!.y > 20 ? 0 : 1; assert.ok(o[side] * i[side] < 0); const e = -o[side] / i[side], t = o[1 - side] / i[1 - side]; assert.ok(e > 0.74 && e < 0.97, `${m} ${deg}° : ${e}`); assert.ok(t > 0.95 && t <= 1, `elle garde sa vitesse le long du mur : ${t}`); }
  for (const id of ['croissant', 'bobsleigh', 'coeur', 'trefle', 'cascade', 'glissade']) { const c = course(id); if (!c || c.id !== id) continue; const k = compile(c); let near = 0, all = 0; for (let i = 0; i < 60; i++) for (const s of [350, 800]) { const a = (i / 60) * 6.283, p = simulate(k, c.start[0], c.start[1], { tick: 0, dx: Math.cos(a) * s, dy: Math.sin(a) * s, mods: 0 }, P, { record: true }).path; for (let j = 2; j < p.length; j += 2) { all++; if (k.caps.some((q) => segDist2(p[j], p[j + 1], q) < (q.r + 8) ** 2)) near++; } } assert.ok(near / all < 0.1, `${id} : collée au bord ${(100 * near / all).toFixed(0)} % du temps`); }
});
test('un courant ne plaque pas la balle contre un mur', () => {
  const c = lab({ forces: [{ k: 'boost', dir: [0.6, -0.8], f: 300, rect: [260, 60, 100, 480] }] } as never), { r } = go(c, 300, 500, 120, -300); let n = 0; for (let j = 0; j < r.path.length; j += 2) if (r.path[j] > 352 && r.path[j + 1] > 60) n++; assert.ok(n < 25, `${n} pas contre le mur`); assert.ok(r.stopped);
});
test('dosage : les petits tirs restent doux, les tirs forts gardent leur élan', () => {
  const c = lab({ outline: [[0, 0], [2000, 0], [2000, 600], [0, 600]], size: [2000, 600] } as never), d = [10, 15, 30, 40, 60, 100].map((n) => go(c, 50, 300, speedOf(n), 0).r.x - 50); const ok = [[15, 30], [36, 55], [120, 155], [200, 245], [400, 480], [950, 1100]]; d.forEach((x, i) => assert.ok(x > ok[i][0] && x < ok[i][1], `${i} : ${x}`));
});
