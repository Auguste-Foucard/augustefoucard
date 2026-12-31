/**
 * Achat de diamants par Stripe Checkout. Le jeu ne voit jamais une carte bancaire : le joueur paie sur la page de Stripe.
 *  - Le client n'envoie qu'un identifiant d'offre. Prix et quantité viennent du catalogue, et sont relus sur la commande au moment de créditer.
 *  - Les diamants arrivent quand Stripe confirme (webhook signé), ou quand le serveur relit lui-même la commande chez Stripe. Les deux chemins finissent dans `credit`,
 *    sous le verrou du jeu : la commande (ppl.pay) et les diamants changent dans la même transaction, une seule fois.
 *  - Clés secrètes : secrets de la fonction (STRIPE_KEY_TEST, STRIPE_KEY). Produits, prix et webhook sont créés par le serveur à la première utilisation, puis notés dans ppl.conf.
 *  - ppl.conf : SHOP = 'live' ouvre la vente à tous ; SHOP_TEST = joueurs (identifiants séparés par des virgules) qui achètent en mode test. Sans l'un ni l'autre, rien n'est en vente.
 */
// @ts-nocheck : exécuté par Deno, à côté de edge.ts
import { PACKS } from '../shared/shop.ts';

export const API = '2026-12-16.endive', TOL = 300, EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.expired', 'charge.refunded', 'charge.dispute.created', 'charge.dispute.closed'];
const enc = new TextEncoder(), hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const form = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => { const n = pre ? `${pre}[${k}]` : k; return v === undefined ? [] : v !== null && typeof v === 'object' ? form(v, n) : [encodeURIComponent(n) + '=' + encodeURIComponent(String(v))]; });
/** Signature d'un webhook : « t=…,v1=… », HMAC-SHA256 de « t.corps », comparée en temps constant, valable cinq minutes. */
export async function signed(raw, header, secret, now = Date.now()) {
  const kv = String(header ?? '').split(',').map((x) => { const i = x.indexOf('='); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }), t = Number(kv.find((x) => x[0] === 't')?.[1]); if (!secret || !Number.isInteger(t) || Math.abs(now / 1000 - t) > TOL) return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), want = hex(await crypto.subtle.sign('HMAC', key, enc.encode(`${t}.${raw}`)));
  return kv.filter((x) => x[0] === 'v1').some(([, v]) => { if (v.length !== want.length) return false; let d = 0; for (let i = 0; i < want.length; i++) d |= v.charCodeAt(i) ^ want.charCodeAt(i); return d === 0; });
}
/** Une commande payée correspond-elle exactement à ce qui a été commandé ? */
export const fits = (s, row) => s.payment_status === 'paid' && s.mode === 'payment' && s.currency === 'eur' && s.amount_total === row.cents && s.livemode === row.live && s.client_reference_id === row.uid && s.metadata?.pack === row.pack;

const whole = (v) => { try { const s = JSON.parse(v); return ['name', 'status', 'siret', 'address', 'mail', 'tel', 'vat'].every((k) => s[k]) && ['name', 'address', 'url'].every((k) => s.med?.[k]); } catch { return false; } };
export function shop({ pg, locked, env, home, api = 'https://api.stripe.com', page }) {
  const keyOf = (live) => { const k = (env(live ? 'STRIPE_KEY' : 'STRIPE_KEY_TEST') ?? '').trim(); return (live ? /^[sr]k_live_/ : /^[sr]k_test_/).test(k) ? k : ''; };
  const call = async (live, method, path, body) => {
    const r = await fetch(api + path, { method, signal: AbortSignal.timeout(15000), headers: { Authorization: 'Bearer ' + keyOf(live), 'Stripe-Version': API, ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, ...(body ? { body: form(body).join('&') } : {}) }), j = await r.json();
    if (!r.ok) throw new Error(`Stripe ${method} ${path.split('?')[0]} : ${r.status} ${j.error?.type ?? ''} ${j.error?.code ?? ''} ${j.error?.param ?? ''}`); return j;
  };
  const known = {}; // réglages Stripe par mode, gardés par ce processus
  const load = async (live, sql = pg) => { const v = (await sql`select v from ppl.conf where k = ${live ? 'STRIPE_LIVE' : 'STRIPE_TEST'}`)[0]?.v; return v ? (known[live] = JSON.parse(v)) : null; };
  const lk = (p) => `ppl_${p.id}_${p.cents}`;
  /** Crée ce qui manque chez Stripe : un produit et un prix par offre, et l'adresse de confirmation. Sans effet quand tout est déjà là. */
  async function ready(live, base) {
    const fp = hex(await crypto.subtle.digest('SHA-256', enc.encode(keyOf(live)))).slice(0, 16), good = (c) => c && c.fp === fp && c.sec && PACKS.every((p) => c.prices[lk(p)]); if (good(known[live])) return known[live];
    return await pg.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(7402512)`; const c = await load(live, tx); if (good(c)) return c;
      const old = await call(live, 'GET', '/v1/prices?active=true&limit=100&' + PACKS.map((p) => 'lookup_keys[]=' + lk(p)).join('&')), prices = Object.fromEntries(old.data.filter((x) => x.currency === 'eur').map((x) => [x.lookup_key, x.id]));
      await Promise.all(PACKS.filter((p) => !prices[lk(p)]).map(async (p) => { const prod = await call(live, 'POST', '/v1/products', { name: `${p.gems.toLocaleString('fr-FR').replace(/\s/g, ' ')} diamants`, description: 'Pocket Putt League, crédités aussitôt sur ton compte de jeu.', images: { 0: `${base}boutique/${p.id}.png` }, metadata: { game: 'ppl', pack: p.id } }); prices[lk(p)] = (await call(live, 'POST', '/v1/prices', { product: prod.id, currency: 'eur', unit_amount: p.cents, lookup_key: lk(p), transfer_lookup_key: true, metadata: { game: 'ppl' } })).id; }));
      let hook = c?.hook, sec = c?.sec;
      if (!sec || c.fp !== fp) { // le secret de signature n'est donné qu'à la création : on remplace notre ancienne adresse, et seulement la nôtre
        for (const w of (await call(live, 'GET', '/v1/webhook_endpoints?limit=100')).data) if (w.url === home && w.metadata?.game === 'ppl') await call(live, 'DELETE', '/v1/webhook_endpoints/' + w.id);
        const w = await call(live, 'POST', '/v1/webhook_endpoints', { url: home, api_version: API, description: 'Pocket Putt League : diamants', metadata: { game: 'ppl' }, enabled_events: { ...EVENTS } }); hook = w.id; sec = w.secret;
      }
      const v = { fp, hook, sec, prices }; await tx`insert into ppl.conf(k, v) values(${live ? 'STRIPE_LIVE' : 'STRIPE_TEST'}, ${JSON.stringify(v)}) on conflict (k) do update set v = excluded.v`; return (known[live] = v);
    });
  }
  /** Mode de vente d'un joueur : réel, test, ou fermé. */
  async function modeOf(uid) {
    const c = Object.fromEntries((await pg`select k, v from ppl.conf where k in ('SHOP', 'SHOP_TEST', 'SELLER')`).map((r) => [r.k, r.v])); if ((c.SHOP_TEST ?? '').split(',').map((x) => x.trim()).includes(uid) && keyOf(false)) return 'test'; return c.SHOP === 'live' && keyOf(true) && whole(c.SELLER) ? 'live' : null; // pas de vente réelle sans mentions légales complètes
  }
  /** Seul endroit où un achat devient des diamants. */
  const credit = (s) => locked(async (l, _c, tx) => {
    const row = (await tx`select * from ppl.pay where id = ${s.id} for update`)[0]; if (!row) { console.error('commande inconnue', s.id); return { done: 'inconnue' }; } if (row.st !== 'open' && row.st !== 'expired') return { done: 'deja' };
    if (!fits(s, row)) { console.error('commande non conforme', s.id, s.payment_status, s.amount_total, s.currency); if (s.payment_status === 'paid') await tx`update ppl.pay set st = 'odd' where id = ${s.id}`; return { done: 'non conforme' }; }
    if (!l.credit(row.uid, row.id, row.gems, row.cents)) throw new Error('déjà crédité hors commande ' + row.id);
    await tx`update ppl.pay set st = 'paid', paid = now(), pi = ${typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id ?? null} where id = ${s.id}`; return { done: 'credite' };
  });
  /** Remboursement ou litige : reprend les diamants, dans la limite du solde ; le reste est noté et suspend les achats du compte. */
  const settle = (pi, change) => locked(async (l, _c, tx) => {
    const row = pi && (await tx`select * from ppl.pay where pi = ${pi} for update`)[0]; if (!row) return { done: 'inconnue' }; const n = change(row), want = Math.max(n.ref, n.st === 'disputed' || n.st === 'lost' ? row.gems : 0); let { back, due } = row;
    if (want > back + due) { const k = l.uncredit(row.uid, row.id, want - back - due); due += want - back - due - k; back += k; } else if (want < back + due) { let d = back + due - want; const q = Math.min(due, d); due -= q; d -= q; if (d) { l.recredit(row.uid, row.id, d); back -= d; } }
    await tx`update ppl.pay set st = ${n.st}, ref = ${n.ref}, back = ${back}, due = ${due} where id = ${row.id}`; return { done: n.st };
  });
  /** Relit chez Stripe les commandes restées ouvertes : le joueur a ses diamants même si le webhook n'est jamais arrivé. */
  async function catchUp(uid) {
    for (const { id, live } of await pg`update ppl.pay set chk = now() where id in (select id from ppl.pay where uid = ${uid} and st = 'open' and at > now() - interval '25 hours' and (chk is null or chk < now() - interval '3 seconds') order by at desc limit 4) returning id, live`) if (keyOf(live)) try { const s = await call(live, 'GET', '/v1/checkout/sessions/' + id); if (s.payment_status === 'paid') await credit(s); else if (s.status === 'expired') await pg`update ppl.pay set st = 'expired' where id = ${id} and st = 'open'`; } catch (e) { console.error('relecture', e.message); }
  }
  return {
    /** Mentions légales. Adresse, téléphone et SIRET ne sortent du serveur que si la vente réelle est ouverte : la loi les exige alors. */
    async legal() { const c = Object.fromEntries((await pg`select k, v from ppl.conf where k in ('SHOP', 'SELLER')`).map((r) => [r.k, r.v])), v = c.SELLER && JSON.parse(c.SELLER), open = c.SHOP === 'live' && whole(c.SELLER); return v ? { seller: open ? v : { name: v.name, mail: v.mail, vat: v.vat } } : { error: 'Mentions légales indisponibles. Réessaie plus tard.' }; },
    async state(uid) { await catchUp(uid); const m = await modeOf(uid); return { on: !!m, test: m === 'test', wait: (await pg`select count(*)::int as n from ppl.pay where uid = ${uid} and st = 'open' and at > now() - interval '1 hour'`)[0].n }; },
    async buy(uid, b, origin) {
      const p = PACKS.find((x) => x.id === b.pack), base = page(origin); if (!p || !base) return { error: 'Article inconnu.' }; if (b.ok !== 1) return { error: 'Coche d’abord la case.' };
      const m = await modeOf(uid); if (!m) return { error: 'La vente de diamants n’est pas ouverte.' }; const live = m === 'live', q = (await pg`select count(*) filter (where at > now() - interval '1 hour')::int as n, coalesce(sum(due), 0)::int as due, count(*) filter (where st in ('disputed', 'lost', 'odd'))::int as bad from ppl.pay where uid = ${uid}`)[0];
      if (q.bad || q.due) return { error: 'Les achats sont suspendus sur ce compte à cause d’un paiement contesté.' }; if (q.n >= 12) return { error: 'Trop d’essais. Réessaie dans une heure.' };
      try {
        const c = await ready(live, base), s = await call(live, 'POST', '/v1/checkout/sessions', { mode: 'payment', line_items: { 0: { price: c.prices[lk(p)], quantity: 1 } }, allowed_payment_method_types: { 0: 'card' }, adaptive_pricing: { enabled: false }, locale: 'fr', submit_type: 'pay', client_reference_id: uid, metadata: { game: 'ppl', pack: p.id }, payment_intent_data: { description: `Pocket Putt League : ${p.gems} diamants`, metadata: { game: 'ppl', pack: p.id } }, custom_text: { submit: { message: 'Diamants crédités aussitôt sur ton compte de jeu. Tu as demandé cette livraison immédiate et renoncé au délai de rétractation de 14 jours.' } }, expires_at: Math.floor(Date.now() / 1000) + 3600, success_url: base + '?achat=ok', cancel_url: base + '?achat=non' });
        if (s.amount_total !== p.cents || s.currency !== 'eur') throw new Error('prix Stripe différent du catalogue');
        await pg`insert into ppl.pay(id, uid, pack, gems, cents, live) values(${s.id}, ${uid}, ${p.id}, ${p.gems}, ${p.cents}, ${live})`; return { url: s.url };
      } catch (e) { console.error('achat', e.message); return { error: 'La page de paiement n’a pas pu s’ouvrir. Rien n’a été débité.' }; }
    },
    /** Webhook. 200 : reçu. 400 : signature refusée. Toute panne remonte en 500, et Stripe renvoie l'événement plus tard. */
    async hook(raw, header) {
      let live = null; for (const m of [true, false]) if (await signed(raw, header, (known[m] ?? (await load(m)))?.sec)) live = m; if (live === null) for (const m of [true, false]) if (await signed(raw, header, (await load(m))?.sec)) live = m;
      if (live === null) return 400; const e = JSON.parse(raw), o = e.data?.object; if (!o || e.livemode !== live) return 400;
      if (e.type === 'checkout.session.completed' || e.type === 'checkout.session.async_payment_succeeded') { if (o.metadata?.game === 'ppl' && o.payment_status === 'paid') await credit(o); }
      else if (e.type === 'checkout.session.expired') await pg`update ppl.pay set st = 'expired' where id = ${o.id} and st = 'open'`;
      else if (e.type === 'charge.refunded') { const r = await settle(o.payment_intent, (x) => ({ st: x.st === 'paid' && o.amount_refunded >= o.amount ? 'refunded' : x.st, ref: Math.max(x.ref, Math.min(x.gems, Math.round((x.gems * o.amount_refunded) / o.amount))) })); if (r.done === 'inconnue' && o.metadata?.game === 'ppl') throw new Error('remboursement reçu avant l’achat'); }
      else if (e.type === 'charge.dispute.created') await settle(o.payment_intent, (x) => ({ st: x.st === 'lost' ? 'lost' : 'disputed', ref: x.ref }));
      else if (e.type === 'charge.dispute.closed') await settle(o.payment_intent, (x) => ({ st: o.status === 'lost' ? 'lost' : x.ref >= x.gems ? 'refunded' : 'paid', ref: x.ref }));
      return 200;
    },
  };
}
