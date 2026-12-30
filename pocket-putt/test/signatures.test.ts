import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BALL } from '../src/shared/data.ts';
import '../src/shared/events.ts';

/** Identifiants présents dans un catalogue écrit `id: …` entre deux repères du fichier. */
const ids = (file: string, from: string, to = '\n};') => { const s = readFileSync(new URL('../src/client/' + file, import.meta.url), 'utf8'), a = s.indexOf(from); assert.ok(a >= 0, from); const t = s.slice(a, s.indexOf(to, a)); return (id: string) => new RegExp(`(^|[\\s{,])${id}: `).test(t); };
test('chaque balle a son aura, sa traînée, sa finition et son son', () => {
  const fin = ids('finish.ts', 'const FIN:'), aura = ids('finish.ts', 'const AURA:'), son = ids('audio.ts', 'const FIN:'), trail = ids('trails.ts', 'const FX:'), noel = ids('trails.ts', 'Object.assign(FX', '\n}'), fin2 = ids('nouvelles.ts', 'const FINS:'), trail2 = ids('nouvelles.ts', 'Object.assign(FX'), aura2 = ids('nouvelles.ts', 'Object.assign(AURAS'), all = [...BALL.values()];
  assert.ok(all.length >= 72, String(all.length));
  const s = readFileSync(new URL('../src/client/reine.ts', import.meta.url), 'utf8'); for (const k of ['FX', 'FIN', 'AURAS']) assert.match(s, new RegExp(`${k}\\.reine = `));
  for (const b of all) if (!b.solo) for (const [k, ok] of [['finition', fin(b.id) || fin2(b.id)], ['aura', aura(b.id) || aura2(b.id)], ['son', son(b.id)], ['traînée', b.skin ? noel(b.id) : trail(b.id) || trail2(b.id)]] as const) assert.ok(ok, `${b.name} (${b.id}) sans ${k}`);
});
test('deux balles ne partagent jamais le même son', () => {
  const s = readFileSync(new URL('../src/client/audio.ts', import.meta.url), 'utf8'), t = s.slice(s.indexOf('const FIN:')), l = [...t.matchAll(/(\w+): '([^']+)'/g)].filter((m) => BALL.has(m[1])).map((m) => m[2]); assert.equal(l.length, BALL.size); assert.equal(new Set(l).size, l.length);
});
test('la finition dure entre une demi-seconde et une seconde et demie, et chaque balle récente a tout ce qui est à elle', () => {
  const l = ids('nouvelles.ts', 'const FINS:'), n = [...BALL.values()].filter((b) => l(b.id)); assert.equal(n.length, 18); assert.deepEqual([3, 4, 5].map((r) => n.filter((b) => b.rar === r).length), [6, 6, 6]);
  const last = readFileSync(new URL('../src/client/finish.ts', import.meta.url), 'utf8').match(/const LAST = \[([^\]]+)\]/)![1].split(',').map(Number); assert.ok(last.every((x) => x >= 0.5 && x <= 1.5));
});
