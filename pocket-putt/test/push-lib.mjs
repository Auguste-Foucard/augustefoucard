// Faux téléphone et faux service de push : garde les vraies clés de l'abonné et déchiffre comme le ferait un navigateur, sans utiliser le code du jeu.
import crypto from 'node:crypto'; import http from 'node:http';
const h = (k, ...d) => { const m = crypto.createHmac('sha256', k); for (const x of d) m.update(x); return m.digest(); }, b = (s) => Buffer.from(s, 'base64url');
export function phone() { const e = crypto.createECDH('prime256v1'); e.generateKeys(); return { e, auth: crypto.randomBytes(16), p256dh: e.getPublicKey().toString('base64url') }; }
export function open(ph, buf) {
  const salt = buf.subarray(0, 16), n = buf[20], as = buf.subarray(21, 21 + n), ct = buf.subarray(21 + n), ikm = h(h(ph.auth, ph.e.computeSecret(as)), 'WebPush: info\0', ph.e.getPublicKey(), as, '\x01'), prk = h(salt, ikm);
  const d = crypto.createDecipheriv('aes-128-gcm', h(prk, 'Content-Encoding: aes128gcm\0\x01').subarray(0, 16), h(prk, 'Content-Encoding: nonce\0\x01').subarray(0, 12)); d.setAuthTag(ct.subarray(-16)); const p = Buffer.concat([d.update(ct.subarray(0, -16)), d.final()]); return p.subarray(0, p.lastIndexOf(2)).toString();
}
/** Vérifie la signature du serveur avec sa clé publique, comme le fait le service de push. */
export function signed(auth, origin) { const [, t, k] = /^vapid t=([^,]+), k=(.+)$/.exec(auth), [a, c, s] = t.split('.'), pub = b(k), key = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') } }), p = JSON.parse(b(c)); return crypto.verify('sha256', Buffer.from(a + '.' + c), { key, dsaEncoding: 'ieee-p1363' }, b(s)) && p.aud === origin && p.exp > Date.now() / 1000 && p.exp < Date.now() / 1000 + 86400 && /^(https:|mailto:)/.test(p.sub) ? k : null; }
/** `codes` : réponses à donner, par abonné (201 par défaut). */
export async function service(port = 0) {
  const phones = new Map(), got = [], codes = new Map(), srv = http.createServer(async (q, r) => { const c = []; for await (const x of q) c.push(x); const id = q.url.slice(1), ph = phones.get(id), code = codes.get(id)?.shift() ?? 201; got.push({ id, at: Date.now(), code, h: q.headers, ok: signed(q.headers.authorization, 'http://127.0.0.1:' + srv.address().port), m: JSON.parse(open(ph, Buffer.concat(c))) }); r.writeHead(code); r.end(); });
  await new Promise((ok) => srv.listen(port, '127.0.0.1', ok)); return { got, codes, add(id) { const p = phone(); phones.set(id, p); return { ep: `http://127.0.0.1:${srv.address().port}/${id}`, k: p.p256dh, a: p.auth.toString('base64url') }; }, close: () => srv.close() };
}
