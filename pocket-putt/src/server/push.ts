/**
 * Notifications push au standard du Web (RFC 8030, 8188, 8291, 8292), avec la seule cryptographie du navigateur : ni service payant, ni bibliothèque.
 * Le contenu est chiffré pour le téléphone du destinataire : le service de push d'Apple, de Google ou de Mozilla le transporte sans pouvoir le lire.
 */
export interface Sub { ep: string; k: string; a: string }
export interface Push { sub: Sub; body: Record<string, unknown>; /** secondes pendant lesquelles le service garde le message d'un téléphone éteint */ ttl: number; /** un message en attente remplace le précédent de même sujet */ topic: string; /** attente avant l'envoi, en ms : essai demandé depuis les réglages */ wait?: number }
export interface Vapid { pub: string; jwk: JsonWebKey; /** contact exigé par la norme : le site */ sub: string }
type Bytes = Uint8Array<ArrayBuffer>;
const te = new TextEncoder(), EC = { name: 'ECDH', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', namedCurve: 'P-256' };
export const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = (s: string): Bytes => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const cat = (...l: Uint8Array[]): Bytes => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; };
const hkdf = async (salt: Bytes, ikm: Bytes, info: Bytes, n: number): Promise<Bytes> => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));

/** Seuls les services de push des navigateurs sont contactés : une adresse fournie par un joueur ne peut viser rien d'autre. */
export const pushHost = (ep: string, any = false) => { try { const u = new URL(ep); return ep.length < 900 && !u.username && (any || (u.protocol === 'https:' && !u.port && /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(u.hostname))); } catch { return false; } };
export const newVapid = async () => { const k = (await crypto.subtle.generateKey(SIG, true, ['sign', 'verify'])) as CryptoKeyPair; return { pub: b64(new Uint8Array((await crypto.subtle.exportKey('raw', k.publicKey)) as ArrayBuffer)), jwk: (await crypto.subtle.exportKey('jwk', k.privateKey)) as JsonWebKey }; };

/** Chiffrement aes128gcm. `me` et `salt` ne sont fournis que par les tests, pour comparer à l'exemple de la norme. */
export async function seal(sub: Sub, text: string, me?: CryptoKeyPair, salt: Bytes = crypto.getRandomValues(new Uint8Array(16))): Promise<Bytes> {
  const key = me ?? ((await crypto.subtle.generateKey(EC, true, ['deriveBits'])) as CryptoKeyPair), ua = unb64(sub.k), as = new Uint8Array((await crypto.subtle.exportKey('raw', key.publicKey)) as ArrayBuffer);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, EC, false, []) } as never, key.privateKey, 256));
  const ikm = await hkdf(unb64(sub.a), shared, cat(te.encode('WebPush: info\0'), ua, as), 32), cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0') as Bytes, 16), iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0') as Bytes, 12);
  const box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(te.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, as.length]), as, box);
}
const jwts = new Map<string, { t: string; exp: number }>();
export async function auth(v: Vapid, ep: string, now = Date.now()) {
  const aud = new URL(ep).origin, id = aud + v.pub; let j = jwts.get(id);
  if (!j || j.exp - now / 1000 < 3600) { const exp = Math.floor(now / 1000) + 12 * 3600, h = b64(te.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(te.encode(JSON.stringify({ aud, exp, sub: v.sub }))), key = await crypto.subtle.importKey('jwk', v.jwk, SIG, false, ['sign']); j = { t: h + '.' + b64(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(h)))), exp }; jwts.set(id, j); }
  return `vapid t=${j.t}, k=${v.pub}`;
}
/** Envoie un message. `dead` : l'abonnement n'existe plus et doit être oublié. Les pannes passagères sont réessayées, jamais une réponse positive. */
export async function send(v: Vapid, p: Push, wait = [1500, 6000]): Promise<'ok' | 'dead' | 'fail'> {
  if (p.wait) await new Promise((r) => setTimeout(r, p.wait));
  const host = new URL(p.sub.ep).hostname, end = Date.now() + p.ttl * 1000; let body: Bytes; try { body = await seal(p.sub, JSON.stringify(p.body)); } catch { return 'dead'; } // clés illisibles
  for (let k = 0; ; k++) {
    let code = 0, why = '';
    try { const r = await fetch(p.sub.ep, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000), headers: { Authorization: await auth(v, p.sub.ep), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(Math.max(0, Math.round((end - Date.now()) / 1000))), Urgency: 'high', Topic: p.topic }, body }); code = r.status; why = (await r.text()).slice(0, 120); } catch (e) { why = String(e).slice(0, 120); }
    if (code >= 200 && code < 300) { console.log('push', host, code); return 'ok'; }
    if (code === 404 || code === 410) { console.log('push', host, code, 'abonnement fermé'); return 'dead'; }
    // Sans réponse, le message est peut-être parti : le même sujet et la même étiquette évitent un doublon à l'écran.
    if ((code && code !== 429 && code < 500) || k >= wait.length || Date.now() + wait[k] > end) { console.error('push', host, code, why); return 'fail'; }
    await new Promise((r) => setTimeout(r, wait[k]));
  }
}
