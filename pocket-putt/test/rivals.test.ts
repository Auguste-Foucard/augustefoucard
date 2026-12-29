import assert from 'node:assert/strict'; import test from 'node:test';
import { cast } from '../src/client/cast.ts'; import { RIVALS } from '../src/shared/rivals.ts';
test('chaque adversaire virtuel a son propre portrait, son pseudo, sa balle et son classement', () => {
  const art = new Set<string>(), names = new Set<string>();
  for (const r of RIVALS) { const a = cast(r.avatar); assert.ok(a && r.name && r.ball && r.r > 0, r.id); assert.equal(r.avatar, r.id); assert.ok(!/undefined|NaN/.test(a[0] + a[1]), r.id); art.add(a[1]); names.add(r.name); assert.equal(cast(r.avatar), a); }
  assert.equal(art.size, RIVALS.length); assert.equal(names.size, RIVALS.length); assert.ok(art.size >= 80);
});
