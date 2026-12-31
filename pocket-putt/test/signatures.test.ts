import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BALL, bare } from '../src/shared/data.ts';
import '../src/shared/events.ts';

/** Identifiants présents dans un catalogue écrit `id: …` entre deux repères du fichier. */
const ids = (file: string, from: string, to = '\n};') => { const s = readFileSync(new URL('../src/client/' + file, import.meta.url), 'utf8'), a = s.indexOf(from); assert.ok(a >= 0, from); const t = s.slice(a, s.indexOf(to, a)); return (id: string) => new RegExp(`(^|[\\s{,])${id}: `).test(t); };
const read = (f: string) => readFileSync(new URL('../src/client/' + f, import.meta.url), 'utf8');
/** Clés d'un catalogue rempli par `Object.assign(NOM, { … })` dans l'un des fichiers des collections récentes. */
const plus = (cat: string) => { const l = ['nouvelles.ts', 'collection.ts', 'cultures.ts', 'saisons.ts'].map(read).join('\n').split(/\n(?=Object\.assign\(|const |export )/).filter((t) => t.startsWith(`Object.assign(${cat},`) || (cat === 'FIN' && t.startsWith('const FINS'))).join('\n'); return (id: string) => new RegExp(`(^|[\\s{,])${id}: `).test(l); };
test('chaque balle a sa finition, sa traînée, son repos, son choc et son son', () => {
  const fin = ids('finish.ts', 'const FIN:'), aura = ids('finish.ts', 'const AURA:'), son = ids('audio.ts', 'const FIN:'), trail = ids('trails.ts', 'const FX:'), noel = ids('trails.ts', 'Object.assign(FX', '\n}'), choc = ids('rebonds.ts', 'BOUNCE'), all = [...BALL.values()], [f2, t2, a2, b2] = ['FIN', 'FX', 'AURAS', 'BOUNCE'].map(plus);
  assert.ok(all.length >= 96, String(all.length)); const s = read('reine.ts'); for (const k of ['FX', 'FIN', 'AURAS']) assert.match(s, new RegExp(`${k}\\.reine = `));
  for (const b of all) if (!b.solo) for (const [k, ok] of [['finition', fin(b.id) || f2(b.id)], ['aura', aura(b.id) || a2(b.id)], ['son', son(b.id)], ['choc', bare(b) || choc(b.id) || b2(b.id)], ['traînée', bare(b) ? noel(b.id) : trail(b.id) || t2(b.id)]] as const) assert.ok(ok, `${b.name} (${b.id}) sans ${k}`);
});
test('deux balles ne partagent jamais le même son', () => {
  const s = read('audio.ts'), t = s.slice(s.indexOf('const FIN:')), l = [...t.matchAll(/(\w+): '([^']+)'/g)].filter((m) => BALL.has(m[1])).map((m) => m[2]); assert.equal(l.length, BALL.size); assert.equal(new Set(l).size, l.length);
});
test('les finitions durent d’une à trois secondes, de plus en plus longues avec la rareté', () => {
  const last = read('finish.ts').match(/const LAST = \[([^\]]+)\]/)![1].split(',').map(Number); assert.equal(last.length, 7); assert.ok(last.every((x, i) => x >= 1 && x <= 3 && (!i || x >= last[i - 1])));
});
