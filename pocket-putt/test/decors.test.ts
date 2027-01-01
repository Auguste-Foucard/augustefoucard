import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../src/shared/courses.ts';
import { airDuDesert, BIOMES, biomeOf, dansLesDunes, fits, natif, pickBiome, skin, type BiomeId } from '../src/client/skins.ts';

const ALL = Object.keys(BIOMES) as BiomeId[], LOOK = new Set(['pal', 'brick', 'theme']);
test('un décor ne change ni les murs, ni les zones, ni l’identifiant', () => {
  for (const c of COURSES) for (const b of ALL) {
    const s = skin(c, b) as unknown as Record<string, unknown>, o = c as unknown as Record<string, unknown>;
    for (const k of new Set([...Object.keys(o), ...Object.keys(s)])) if (!LOOK.has(k)) assert.equal(s[k], o[k], `${c.id}/${b} ${k}`);
    assert.equal(biomeOf(skin(c, b)), fits(c).includes(b) ? b : undefined);
  }
});
test('même décor pour tous, jamais deux fois dans une rencontre, et chacun sort', () => {
  const n = new Map<string, number>(); let same = 0;
  for (let i = 0; i < 6000; i++) {
    const l = [0, 1, 2].map((k) => COURSES[(i * 37 + k * 53) % COURSES.length]), r = [0, 1, 2].map((k) => pickBiome('m' + i, k, l)), w = r.filter(Boolean);
    assert.deepEqual(r, [0, 1, 2].map((k) => pickBiome('m' + i, k, l))); const x = w.filter((b) => b !== 'arabie'); assert.equal(new Set(x).size, x.length); r.forEach((b, k) => { if (b) assert.ok(fits(l[k]).includes(b)); n.set(b ?? 'origine', (n.get(b ?? 'origine') ?? 0) + 1); }); same += Number(!w.length);
  }
  const p = Object.fromEntries([...n].map(([k, v]) => [k, +((v / 18000) * 100).toFixed(1)])); console.log(p, 'sans décor', same / 60);
  for (const b of ALL) assert.ok((n.get(b) ?? 0) > 18000 * 0.04, b); assert.ok(p.origine > 25 && p.origine < 45);
});
test('le ralenti d’un beau coup retrouve le décor de la rencontre', () => {
  const l = COURSES.slice(20, 23), look = [l.map((c) => c.id), 2] as [string[], number]; assert.equal(pickBiome(look[0][0] + 'AB', look[1], look[0].map((x) => COURSES.find((c) => c.id === x)!)), pickBiome(l[0].id + 'AB', 2, l));
});
test('sable, eau et herbe se distinguent nettement dans chaque décor', () => {
  const v = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  for (const b of ALL) { const p = BIOMES[b].pal as Record<string, string>, d = (x: string, y: string) => Math.hypot(...v(p[x]).map((q, i) => q - v(p[y])[i])); for (const [x, y] of [['g1', 'sand'], ['g1', 'liquid'], ['g1', 'edgeTop'], ['g1', 'solidTop'], ['sand', 'liquid']]) assert.ok(d(x, y) > 70, `${b} ${x}/${y} ${d(x, y).toFixed(0)}`); }
});
test('Dunes d’Arabie : les six terrains et les anciens terrains de désert y restent toujours, d’autres y passent au hasard', () => {
  const six = COURSES.filter((c) => c.id.startsWith('a-')); assert.equal(six.length, 6); for (const c of six) assert.ok(dansLesDunes(c.id) && dansLesDunes(c.id + '~m'));
  let autres = 0; for (const c of COURSES) for (let i = 0; i < 40; i++) { const b = pickBiome('z' + i + c.id, 0, [c]); if (dansLesDunes(c.id)) { assert.equal(b, 'arabie'); assert.equal(biomeOf(natif(c)), 'arabie'); } else { assert.equal(natif(c), c); if (b === 'arabie') autres++; } } assert.ok(autres > 100);
});
test('musique du désert : seulement si la première manche est dans le désert, un morceau sur deux', () => {
  assert.equal(airDuDesert('x', 'plage' as never), -1); assert.equal(airDuDesert('x', undefined), -1); let n = 0; for (let i = 0; i < 4000; i++) { const id = Math.random().toString(16).slice(2, 14), a = airDuDesert(id, 'arabie'); assert.ok(a === 0 || a === 1); assert.equal(a, airDuDesert(id, 'arabie')); n += a; } assert.ok(n > 1850 && n < 2150, String(n));
});
