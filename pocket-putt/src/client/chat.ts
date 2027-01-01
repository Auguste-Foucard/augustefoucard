/**
 * Messagerie privée. Le panneau vit à part du reste de l'interface : il n'est jamais reconstruit pendant qu'on écrit,
 * et suit exactement la partie visible de l'écran quand le clavier de l'iPhone s'ouvre. En partie, il laisse le tableau de marque et le chronomètre visibles.
 */
import { status } from './titre.ts';
import { net } from './net.ts';
import { icon } from './icons.ts';
import { face } from './photo.ts';
import { buzz, sfx } from './audio.ts';
type Any = Record<string, any>;
interface Msg { id: number; a: string; ts: number; txt: string; /** envoi en cours ou refusé */ st?: 'wait' | 'fail' }
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export interface Host { friends(): Any[]; me(): string; full(): number; toast(html: string, uid: string): void; changed(): void }
let H: Host, box: HTMLElement, list: HTMLElement, field: HTMLInputElement, uid = '', l: Msg[] = [], more = false, busy = false, tmp = -1, kbWait = 0, kbH = 0, tries = 0, low = true;
import { qui } from './qui.ts';
import * as notif from './notif.ts';
const DRAFT = new Map<string, string>();
const playing = () => document.body.classList.contains('playing');
export const unread = () => H.friends().reduce((a, f) => a + (f.un ?? 0), 0);
export const isOpen = () => !box.hidden;

export function initChat(h: Host) {
  H = h; box = document.createElement('section'); box.id = 'dm'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Messages privés');
  box.innerHTML = `<header></header><div class="ml"></div><form autocomplete="off"><input id="dmi" type="text" maxlength="300" enterkeyhint="send" autocomplete="off" placeholder="Ton message" aria-label="Ton message"><button class="snd" aria-label="Envoyer">${icon('send')}</button></form>`;
  document.body.append(box); list = box.querySelector('.ml')!; field = box.querySelector('input')!;
  // Toucher « Envoyer » ne ferme pas le clavier.
  const snd = box.querySelector('.snd')!; for (const t of ['pointerdown', 'mousedown']) snd.addEventListener(t, (e) => e.preventDefault());
  box.querySelector('form')!.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); void send(); });
  field.addEventListener('input', () => DRAFT.set(uid, field.value));
  field.addEventListener('focus', () => { if (matchMedia('(pointer:coarse)').matches) { kbWait = performance.now() + 900; tries = 4; setTimeout(layout, 950); } low = true; layout(); });
  field.addEventListener('blur', () => { kbWait = 0; setTimeout(() => { layout(); if (isOpen()) scrollTo(0, 0); }, 60); });
  list.addEventListener('scroll', () => { low = list.scrollHeight - list.scrollTop - list.clientHeight < 60; if (uid && more && !busy && list.scrollTop < 40) void load(l[0]?.id); }, { passive: true });
  for (const t of ['resize', 'scroll']) visualViewport?.addEventListener(t, layout); addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && isOpen() && uid) read(); });
}
/** Place le panneau dans la partie visible de l'écran : au-dessus du clavier s'il est ouvert, jusqu'au bord bas sinon. */
export function layout() {
  if (!box || box.hidden) return; const v = visualViewport, full = Math.max(innerHeight, H.full()), here = document.activeElement === field, open = !!v && full - v.height > 120, kb = here && (open || performance.now() < kbWait);
  if (kb && open) kbH = v!.height; const top = kb && v ? Math.max(0, Math.round(v.offsetTop)) : 0, h = kb ? Math.round(open ? v!.height : kbH || full * 0.5) : full;
  const hud = playing() ? Math.round(document.querySelector('#hudtop')?.getBoundingClientRect().bottom ?? 0) + 8 : 0, at = hud && h - hud >= 230 ? hud : 0; // trop petit écran : le panneau prend toute la place
  box.style.top = top + at + 'px'; box.style.height = h - at + 'px'; box.classList.toggle('kb', kb); box.classList.toggle('low', at > 0);
  if (kb && top > 0 && tries-- > 0) scrollTo(0, 0); if (low) list.scrollTop = 1e7;
}
export function openChat(u = '') {
  const f = H.friends().find((x) => x.uid === u); uid = f ? u : ''; l = []; more = false; low = true; box.hidden = false; document.body.classList.add('dming'); field.value = DRAFT.get(uid) ?? ''; draw(true); layout(); sfx('open'); if (uid) { notif.clear('m:' + uid); void load(); }
}
export function closeChat() { if (box.hidden) return; field.blur(); box.hidden = true; uid = ''; l = []; document.body.classList.remove('dming'); H.changed(); }
/** Liste d'amis mise à jour : statuts et messages non lus. */
export function refresh() { if (!box || box.hidden) return; if (uid && !H.friends().some((f) => f.uid === uid)) return openChat(); draw(!uid); layout(); }
export function reload() { if (box && !box.hidden && uid) void load(); }
async function load(before?: number) {
  const u = uid; busy = true; const r = await net.ask('dms', { uid: u, ...(before ? { before } : {}) }); busy = false; if (u !== uid || box.hidden) return; if (r.error) { if (!l.length) list.innerHTML = `<p class="mute c">${esc(r.error)}</p>`; return; }
  const h = list.scrollHeight, t = list.scrollTop, keep = l.filter((m) => !r.l.some((x: Msg) => x.id === m.id)); more = !!r.more; l = before ? [...r.l, ...keep] : [...r.l, ...keep.filter((m) => m.st)]; const f = H.friends().find((x) => x.uid === u); if (f && !before) f.un = 0; draw(true); H.changed();
  if (before) list.scrollTop = t + list.scrollHeight - h; else { low = true; list.scrollTop = 1e7; }
}
function read() { const last = l.filter((m) => !m.st).at(-1), f = H.friends().find((x) => x.uid === uid); if (!last || document.hidden) return; if (f) f.un = 0; notif.clear('m:' + uid); net.send('dmread', { uid, id: last.id }); H.changed(); }
/** Message reçu en direct (ou envoyé depuis un autre appareil). */
export function onDm(m: Any) {
  const f = H.friends().find((x) => x.uid === m.with), mine = m.d.a === H.me();
  if (isOpen() && uid === m.with) { if (!l.some((x) => x.id === m.d.id)) { if (mine) { const k = l.findIndex((x) => x.st === 'wait' && x.txt === m.d.txt); if (k >= 0) l.splice(k, 1); } l.push(m.d); draw(true); if (mine) low = true; if (low) list.scrollTop = 1e7; } if (!mine) { sfx('say'); read(); } return; }
  if (mine) return; if (f) f.un = m.n; H.changed(); refresh(); sfx('say'); buzz(12); if (!isOpen()) H.toast(`${face(m.who, '', 'sm')}<span><b>${esc(m.who.name)}</b>${esc(m.d.txt.length > 60 ? m.d.txt.slice(0, 58) + '…' : m.d.txt)}</span>`, m.with);
}
async function send() {
  const txt = field.value.trim(), u = uid; if (!txt || !u) return; const m: Msg = { id: tmp--, a: H.me(), ts: net.now(), txt, st: 'wait' }; l.push(m); field.value = ''; DRAFT.delete(u); low = true; draw(true); list.scrollTop = 1e7;
  const r = await net.ask('dm', { uid: u, txt }); if (r.error) { m.st = 'fail'; if (u === uid) { if (!field.value) { l = l.filter((x) => x !== m); field.value = txt; DRAFT.set(u, txt); } draw(true); note(r.error); } } else if (l.includes(m)) { if (l.some((x) => x.id === r.sent)) l = l.filter((x) => x !== m); else { m.id = r.sent; delete m.st; } draw(true); }
}
function note(t: string) { list.insertAdjacentHTML('beforeend', `<p class="err" role="alert">${esc(t)}</p>`); list.scrollTop = 1e7; }
const day = (t: number) => { const d = new Date(t), n = new Date(net.now()), k = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 864e5); return k <= 0 ? 'Aujourd’hui' : k === 1 ? 'Hier' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); };
function draw(body: boolean) {
  const f = H.friends().find((x) => x.uid === uid), n = unread(), x = `<button data-a="dmclose" aria-label="Fermer">${icon('close')}</button>`; box.classList.toggle('conv', !!f);
  const h = f ? `<button data-a="dm" aria-label="Toutes les conversations">${icon('back')}${n ? `<span class="dot">${n}</span>` : ''}</button>${face(f, '', 'sm')}<div class="grow">${qui(f)}${status(f)}</div>${x}` : `<h2 class="grow">Messages</h2>${x}`, e = box.querySelector('header')!; if (e.innerHTML !== h) e.innerHTML = h;
  if (!body) return; const top = list.scrollTop;
  if (!f) { const a = [...H.friends()].sort((p, q) => (q.un ?? 0) - (p.un ?? 0) || (q.lm ?? 0) - (p.lm ?? 0)); list.innerHTML = (a.length && !notif.asked() && notif.state() === 'ok' ? `<button class="li ntf" data-a="notif:mif:true">${icon('chat')}<div class="grow"><b>Activer les notifications</b><small>Messages, invitations et demandes d’ami, même jeu fermé.</small></div></button>` : '') + (a.length ? a.map((q) => `<button class="li" data-a="dm:${q.uid}">${face(q)}<div class="grow"><b>${esc(q.name)}</b>${status(q)}</div>${q.un ? `<span class="dot">${q.un}</span>` : ''}</button>`).join('') : '<p class="mute c">Ajoute un ami pour lui écrire.</p>'); list.scrollTop = top; return; }
  let d = ''; list.innerHTML = l.length ? l.map((m, i) => { const k = day(m.ts), s = k === d ? '' : `<p class="day">${(d = k)}</p>`, me = m.a === H.me(), p = l[i + 1], end = !p || p.a !== m.a || p.ts - m.ts > 3e5; return `${s}<div class="mg${me ? ' me' : ''}${m.st ? ' ' + m.st : ''}${end ? ' end' : ''}"><span>${esc(m.txt)}</span>${m.st === 'fail' ? '<small>Non envoyé</small>' : end ? `<small class="num">${new Date(m.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</small>` : ''}</div>`; }).join('') : busy ? '' : `<p class="mute c">Écris le premier message à ${esc(f.name)}.</p>`; list.scrollTop = top;
}
