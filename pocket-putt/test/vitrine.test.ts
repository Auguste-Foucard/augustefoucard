// Chaque balle illustrée a son image haute définition, carrée, en 1024, et légère.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { BALLS } from '../src/shared/data.ts';
test('images haute définition des balles', () => {
  for (const b of BALLS) { if (b.img === undefined) continue; const p = `static/img/hd/${b.img}.webp`; assert.ok(existsSync(p), `${b.name} : ${p} manque (voir scripts/hd)`); const f = readFileSync(p); assert.equal(f.toString('latin1', 12, 16), 'VP8 ', p); assert.deepEqual([f.readUInt16LE(26) & 0x3fff, f.readUInt16LE(28) & 0x3fff], [1024, 1024], p); assert.ok(f.length < 260000, `${p} : ${f.length}`); }
});
test('rien de la vitrine dans les parties', () => { for (const f of ['game', 'render', 'trails', 'finish']) { const p = `src/client/${f}.ts`; if (existsSync(p)) assert.ok(!/vitrine\.ts|__HD__/.test(readFileSync(p, 'utf8')), p); } });
