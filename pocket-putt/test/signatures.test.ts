import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BALL } from '../src/shared/data.ts';
import '../src/shared/events.ts';

/** Identifiants présents dans un catalogue écrit `id: …` entre deux repères du fichier. */
const ids = (file: string, from: string, to = '\n};') => { const s = readFileSync(new URL('../src/client/' + file, import.meta.url), 'utf8'), a = s.indexOf(from); assert.ok(a >= 0, from); const t = s.slice(a, s.indexOf(to, a)); return (id: string) => new RegExp(`(^|[\\s{,])${id}: `).test(t); };
test('chaque balle a son aura, sa traînée, sa finition et son son', () => {
  const fin = ids('finish.ts', 'const FIN:'), aura = ids('finish.ts', 'const AURA:'), son = ids('audio.ts', 'const FIN:'), trail = ids('trails.ts', 'const FX:'), noel = ids('trails.ts', 'Object.assign(FX', '\n}'), all = [...BALL.values()];
  assert.ok(all.length >= 54, String(all.length));
  for (const b of all) for (const [k, ok] of [['finition', fin(b.id)], ['aura', aura(b.id)], ['son', son(b.id)], ['traînée', b.skin ? noel(b.id) : trail(b.id)]] as const) assert.ok(ok, `${b.name} (${b.id}) sans ${k}`);
});
test('deux balles ne partagent jamais le même son', () => {
  const s = readFileSync(new URL('../src/client/audio.ts', import.meta.url), 'utf8'), t = s.slice(s.indexOf('const FIN:')), l = [...t.matchAll(/(\w+): '([^']+)'/g)].filter((m) => BALL.has(m[1])).map((m) => m[2]); assert.equal(l.length, BALL.size); assert.equal(new Set(l).size, l.length);
});
