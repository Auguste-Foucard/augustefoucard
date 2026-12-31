/**
 * Notifications push de cet appareil : abonnement auprès du téléphone, choix par type, pastille de l'icône, ouverture au bon endroit.
 * Les choix sont propres à l'appareil ; l'abonnement est rattaché au compte connecté.
 */
import { net } from './net.ts';
export type Kind = 'm' | 'i' | 'f';
export const KINDS: [Kind, string][] = [['m', 'Messages'], ['i', 'Invitations à jouer'], ['f', 'Demandes d’ami']];
const N = navigator as Navigator & { standalone?: boolean; setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> }, KEY = 'ppl.push';
const able = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
/** iPhone dans Safari : les notifications n'existent qu'une fois le jeu posé sur l'écran d'accueil. */
const safari = N.standalone === false;
let key = '', done = false;
const want = () => localStorage.getItem(KEY) ?? '';
export const asked = () => localStorage.getItem(KEY) !== null;
export const on = (k: Kind) => able && Notification.permission === 'granted' && want().includes(k);
export const state = (): 'ok' | 'safari' | 'blocked' | 'none' => (safari ? 'safari' : !able || !key ? 'none' : Notification.permission === 'denied' ? 'blocked' : 'ok');
const b64 = (b: ArrayBuffer | null) => btoa(String.fromCharCode(...new Uint8Array(b ?? new ArrayBuffer(0)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const raw = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const reg = () => Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(new Error('sw')), 10000))]);

/** Abonne l'appareil, ou remet l'abonnement à jour. Renvoie un message en cas d'échec. */
async function subscribe(): Promise<string> {
  try {
    const pm = (await reg()).pushManager; let s = await pm.getSubscription(); if (s && b64(s.options.applicationServerKey) !== key) { await s.unsubscribe(); s = null; }
    s ??= await pm.subscribe({ userVisibleOnly: true, applicationServerKey: raw(key) }); const r = await net.ask('push', { ep: s.endpoint, k: b64(s.getKey('p256dh')), a: b64(s.getKey('auth')), w: want() }); return r.error ?? '';
  } catch { return 'Le téléphone n’a pas pu activer les notifications. Réessaie dans un instant.'; }
}
/** À chaque connexion : l'abonnement a pu être renouvelé par le téléphone, ou le compte changer. */
export function sync(vk?: string) { key = vk ?? ''; if (done || !able || !key || !want() || Notification.permission !== 'granted') return; done = true; void subscribe().then((e) => { if (e) done = false; }); }
export const offline = () => { done = false; };
/** Change un ou plusieurs choix. À appeler directement depuis un toucher : la demande d'autorisation l'exige. */
export async function set(kinds: string, yes: boolean): Promise<string> {
  if (yes && Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') return Notification.permission === 'denied' ? 'Notifications refusées. Tu peux les autoriser dans les réglages du téléphone.' : 'Notifications non activées.';
  const old = localStorage.getItem(KEY), w = KINDS.map(([k]) => k).filter((k) => (kinds.includes(k) ? yes : on(k))).join(''); localStorage.setItem(KEY, w); let e = '';
  if (w) e = await subscribe(); else try { const s = await (await reg()).pushManager.getSubscription(); if (s) { const r = await net.ask('push', { ep: s.endpoint, w: '' }); e = r.error ?? ''; if (!e) await s.unsubscribe(); } } catch { /* déjà désabonné */ }
  if (e) { if (old === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, old); } return e;
}
/** Adresse de l'abonnement, pour l'oublier à la déconnexion : le prochain joueur de ce téléphone ne doit pas recevoir les messages du précédent. */
export async function endpoint(): Promise<string | undefined> { if (!able || !want()) return; try { return (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription())?.endpoint; } catch { return; } }

/** Envoie un essai à cet appareil. Renvoie un message en cas d'échec. */
export async function test(): Promise<string> { const s = await subscribe(); if (s) return s; const ep = await endpoint(); return ep ? ((await net.ask('pushtest', { ep })).error ?? '') : 'Cet appareil n’est pas encore inscrit.'; }

let shown = -1;
/** Messages non lus sur l'icône de l'application, quand le téléphone sait l'afficher. */
export function badge(n: number, force = false) { if (n === shown && !force) return; shown = n; try { void (n ? N.setAppBadge?.(n) : N.clearAppBadge?.())?.catch(() => {}); } catch { /* non pris en charge */ } }
/** Retire de l'écran de verrouillage ce qui vient d'être vu dans le jeu. */
export function clear(tag: string) { if (able) void navigator.serviceWorker.getRegistration().then((r) => r?.getNotifications()).then((l) => l?.forEach((n) => { if (n.tag.startsWith(tag)) n.close(); })).catch(() => {}); }

let last = '', lastAt = 0, go: (to: string) => void = () => {};
const BOX = 'putt-go';
const take = (to: unknown) => { if (typeof to !== 'string' || (to === last && performance.now() - lastAt < 6000)) return; last = to; lastAt = performance.now(); void globalThis.caches?.delete(BOX).catch(() => {}); go(to); };
/** Destination laissée par une notification touchée : l'iPhone ouvre parfois l'application sans transmettre l'adresse demandée. */
async function box() { try { const r = await (await caches.open(BOX)).match('./go'); if (!r) return; const m = await r.json(); await caches.delete(BOX); if (Date.now() - m.ts < 6e4) take(m.go); } catch { /* pas de cache */ } }
export function init(f: (to: string) => void) {
  go = f; const q = new URLSearchParams(location.search).get('go'); if (q) { history.replaceState(null, '', location.pathname + location.hash); take(q); }
  if (!able) return; navigator.serviceWorker.addEventListener('message', (e) => take(e.data?.go)); if (!q) void box(); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => void box(), 250); });
}
