import test from 'node:test'; import assert from 'node:assert/strict';
import { auth, b64, newVapid, pushHost, seal, send, unb64 } from '../src/server/push.ts';
// @ts-ignore : outil d'essai sans types
import { open, phone, service, signed } from './push-lib.mjs';
test('chiffrement identique à l’exemple de la norme (RFC 8291, annexe A)', async () => {
  const pub = unb64('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8'), jwk = { kty: 'EC', crv: 'P-256', x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)) }, alg = { name: 'ECDH', namedCurve: 'P-256' };
  const me = { publicKey: await crypto.subtle.importKey('jwk', jwk, alg, true, []), privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, alg, true, ['deriveBits']) };
  const out = await seal({ ep: '', k: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', a: 'BTBZMqHH6r4Tts7J_aSIgg' }, 'When I grow up, I want to be a watermelon', me, unb64('DGv6ra1nlYgDCS1FRnbzlw'));
  assert.equal(b64(out), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('un vrai abonné relit le message, accents compris, et la signature est valable', async () => {
  const p = phone(), t = JSON.stringify({ t: 'Zoé', b: 'Ça roule ? ⛳️ ' + 'é'.repeat(140) }); assert.equal(open(p, Buffer.from(await seal({ ep: '', k: p.p256dh, a: p.auth.toString('base64url') }, t))), t);
  const v = { ...(await newVapid()), sub: 'https://exemple.fr' }; assert.equal(signed(await auth(v, 'https://web.push.apple.com/abc'), 'https://web.push.apple.com'), v.pub);
});
test('seuls les vrais services de push sont contactés', () => {
  for (const u of ['https://fcm.googleapis.com/fcm/send/x', 'https://web.push.apple.com/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://db5p.notify.windows.com/w/?token=x']) assert.ok(pushHost(u), u);
  for (const u of ['http://fcm.googleapis.com/x', 'https://exemple.fr/x', 'https://web.push.apple.com.exemple.fr/x', 'https://evilpush.apple.com.fr/', 'https://127.0.0.1/', 'https://a@fcm.googleapis.com/', 'https://fcm.googleapis.com:8443/', 'pas une adresse', 'file:///etc/passwd']) assert.ok(!pushHost(u), u);
});
test('une panne passagère est réessayée, un abonnement fermé oublié, un succès jamais répété', async () => {
  const s = await service(), v = { ...(await newVapid()), sub: 'https://exemple.fr' }, go = (id: string, codes: number[]) => { const sub = s.add(id); s.codes.set(id, codes); return send(v, { sub, body: { id }, ttl: 60, topic: 't' }, [10, 20]); }, n = (id: string) => s.got.filter((g: { id: string }) => g.id === id).length;
  try { assert.equal(await go('a', [201]), 'ok'); assert.equal(n('a'), 1); assert.equal(await go('b', [503, 429, 201]), 'ok'); assert.equal(n('b'), 3); assert.equal(await go('c', [410]), 'dead'); assert.equal(n('c'), 1); assert.equal(await go('d', [403]), 'fail'); assert.equal(n('d'), 1); assert.equal(await go('e', [500, 500, 500, 500]), 'fail'); assert.equal(n('e'), 3); assert.ok(s.got.every((g: { ok: string; h: Record<string, string> }) => g.ok === v.pub && Number(g.h.ttl) > 50 && g.h.urgency === 'high')); } finally { s.close(); }
});
