/**
 * Conversation de la partie, commune à ses joueurs et à ses spectateurs. Le panneau occupe le bas de l'écran : le tableau de marque, le chronomètre et le haut
 * du terrain restent visibles et le jeu continue. Avec le clavier de l'iPhone, il suit exactement la partie visible de l'écran. Rien ici n'agit sur la partie.
 */
import { net } from './net.ts';
import { icon } from './icons.ts';
import { sfx } from './audio.ts';
import { art } from './art.ts';
import { face } from './photo.ts';
import { QUICK } from '../shared/data.ts';
import { lien } from './qui.ts';
import type { Talk } from '../shared/match.ts';
type Msg = Talk & { /** envoi en cours ou refusé */ st?: 'wait' | 'fail' };
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export interface Host { me(): { id: string; name: string } | null; /** couleur d'une équipe */ color(team: number): string; full(): number; /** bas du tableau de marque */ hud(): number; /** mon équipe, ou -1 si j'observe */ team(): number; /** joueur bloqué : je ne lis plus ce qu'il écrit */ bloque(uid: string): boolean; /** messages privés non lus ; `null` : pas d'accès d'ici */ dms(): number | null; changed(): void }
/** Choix gardés sur l'appareil : aperçus pendant le jeu, messages des spectateurs. */
const opt = Object.assign({ peek: true, eyes: true }, JSON.parse(localStorage.getItem('ppl.talk') ?? '{}') as object);
let H: Host, box: HTMLElement, list: HTMLElement, field: HTMLInputElement, peeks: HTMLElement, heads: HTMLElement, pills: HTMLElement, mid = '', l: Msg[] = [], seen = 0, tmp = -1, kbWait = 0, kbH = 0, tries = 0, low = true;
const mine = (m: Msg) => m.uid === H.me()?.id, shown = () => l.filter((m) => !H.bloque(m.uid) && (opt.eyes || m.team !== undefined || mine(m)));
export const isOpen = () => !!box && !box.hidden;
export const fresh = () => (box ? shown().filter((m) => m.id > seen && !mine(m)).length : 0);

export function initTalk(h: Host) {
  H = h; box = document.createElement('section'); box.id = 'talk'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Chat de la partie');
  box.innerHTML = `<header></header><div class="ml" aria-live="polite"></div><div class="qk"></div><form autocomplete="off"><input id="tki" type="text" maxlength="160" enterkeyhint="send" autocomplete="off" placeholder="Ton message" aria-label="Ton message"><button class="snd" aria-label="Envoyer">${icon('send')}</button></form>`;
  peeks = document.createElement('div'); peeks.id = 'peeks'; peeks.innerHTML = '<div class="hds"></div><div class="pls"></div>'; heads = peeks.firstChild as HTMLElement; pills = peeks.lastChild as HTMLElement; document.body.append(peeks, box); list = box.querySelector('.ml')!; field = box.querySelector('input')!;
  // Toucher « Envoyer » ou un message rapide ne ferme pas le clavier.
  for (const s of ['.snd', '.qk']) for (const t of ['pointerdown', 'mousedown']) box.querySelector(s)!.addEventListener(t, (e) => { if (document.activeElement === field) e.preventDefault(); });
  box.querySelector('form')!.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); const t = field.value.trim(); if (t) { field.value = ''; void send(t); } });
  field.addEventListener('focus', () => { if (matchMedia('(pointer:coarse)').matches) { kbWait = performance.now() + 900; tries = 4; setTimeout(layout, 950); } low = true; layout(); });
  field.addEventListener('blur', () => { kbWait = 0; setTimeout(() => { layout(); if (isOpen()) scrollTo(0, 0); }, 60); });
  list.addEventListener('scroll', () => { low = list.scrollHeight - list.scrollTop - list.clientHeight < 60; }, { passive: true });
  for (const t of ['resize', 'scroll']) visualViewport?.addEventListener(t, layout); addEventListener('resize', layout);
}
/** Clavier fermé : le bas de l'écran. Clavier ouvert : toute la place entre le tableau de marque et le clavier, ou tout l'espace visible s'il en reste trop peu. */
export function layout() {
  if (!isOpen()) return; const v = visualViewport, full = Math.max(innerHeight, H.full()), here = document.activeElement === field, open = !!v && full - v.height > 120, kb = here && (open || performance.now() < kbWait);
  if (kb && open) kbH = v!.height; const top = kb && v ? Math.max(0, Math.round(v.offsetTop)) : 0, h = kb ? Math.round(open ? v!.height : kbH || full * 0.5) : full, hud = H.hud() + 8, room = h - hud;
  const at = kb ? (room >= 210 ? hud : 0) : Math.max(room >= 210 ? hud : 0, h - Math.max(250, Math.min(380, Math.round(full * 0.44)))); box.style.top = top + at + 'px'; box.style.height = h - at + 'px'; box.classList.toggle('kb', kb); box.classList.toggle('tight', kb && h - at < 300);
  if (kb && top > 0 && tries-- > 0) scrollTo(0, 0); if (low) list.scrollTop = 1e7;
}
export function openTalk() { if (!mid) return; box.hidden = false; low = true; hush(); mark(); draw(); layout(); sfx('open'); H.changed(); }
export function closeTalk() { if (!isOpen()) return; field.blur(); box.hidden = true; H.changed(); }
/** Partie rejointe, reprise après une coupure, ou nouvelle manche : la conversation vient du serveur. */
export function setTalk(id: string, talk: Talk[] = []) {
  const same = id === mid; if (!same) { closeTalk(); field.value = ''; hush(); } l = same ? [...talk, ...l.filter((m) => m.st)] : [...talk]; mid = id; if (!same) seen = l.at(-1)?.id ?? 0; if (isOpen()) { mark(); draw(); } H.changed();
}
export function endTalk() { closeTalk(); mid = ''; l = []; hush(); heads.innerHTML = ''; }
const mark = () => { seen = Math.max(seen, ...l.filter((m) => !m.st).map((m) => m.id)); };
export function onTalk(q: { mid: string; d: Talk }) {
  if (q.mid !== mid || l.some((m) => m.id === q.d.id)) return; const me = mine(q.d); if (me) { const k = l.findIndex((m) => m.st === 'wait' && m.txt === q.d.txt); if (k >= 0) l.splice(k, 1); low = true; }
  const w = l.findIndex((m) => m.st); if (w < 0) l.push(q.d); else l.splice(w, 0, q.d); if (isOpen() || me) { if (me || (opt.peek && shown().includes(q.d))) balloon(q.d, false); } if (isOpen()) { mark(); draw(); if (!me && shown().includes(q.d)) sfx('say'); return; }
  if (me || !shown().includes(q.d)) return; if (opt.peek && !balloon(q.d)) peek(q.d); H.changed();
}
/** Têtes des spectateurs, au bord du terrain, pour ceux qui jouent comme pour ceux qui regardent. Trois au plus, la mienne d'abord. */
export function setHeads(id: string, who: Record<string, any>[] = []) {
  if (id !== mid) return; const me = H.me()?.id, a = [...who].sort((p, q) => Number(q.uid === me) - Number(p.uid === me)), keep = new Set(a.slice(0, 3).map((w) => w.uid)); for (const e of [...heads.children] as HTMLElement[]) if (!keep.has(e.dataset.u!)) e.remove();
  for (const w of a.slice(0, 3)) { let e = head(w.uid); if (!e) { e = document.createElement('div'); e.className = 'hd'; e.dataset.u = w.uid; } const h = face(w, '', 'sm'), f = e.firstElementChild; if (!f) e.innerHTML = `<i>${h}</i>`; else if (!f.querySelector('.av')) f.innerHTML = h; heads.append(e); }
}
const head = (uid: string) => ([...heads.children] as HTMLElement[]).find((e) => e.dataset.u === uid);
/** Message d'un spectateur : une bulle à côté de sa tête. Faux si sa tête n'est pas affichée. */
function balloon(m: Msg, sound = true) {
  const e = m.team === undefined ? head(m.uid) : null; if (!e) return false; if (sound) sfx('say', 0.5, 0.6); e.querySelector('p')?.remove(); const p = document.createElement('p'); p.textContent = m.txt; e.append(p); setTimeout(() => p.remove(), 4500 + 35 * m.txt.length); return true;
}
/** Efface les aperçus en cours ; les têtes restent. */
function hush() { pills.innerHTML = ''; for (const p of heads.querySelectorAll('p')) p.remove(); }
/** Aperçu discret pendant le jeu : il ne prend jamais le doigt et s'efface seul. */
function peek(m: Msg) { sfx('say', 0.5, 0.6); const e = document.createElement('p'); e.innerHTML = `${who(m)} ${esc(m.txt)}`; while (pills.children.length > 1) pills.firstChild!.remove(); pills.append(e); setTimeout(() => e.remove(), 4500); }
const who = (m: Msg) => `<b${lien(m)}${m.team === undefined ? ' class="ey"' : ` style="--c:${H.color(m.team)}"`}>${m.team === undefined ? icon('eye') : ''}${esc(m.name)}</b>`;
async function send(txt: string) {
  const me = H.me(); if (!me) return; const t = H.team(), id = mid, m: Msg = { id: tmp--, uid: me.id, name: me.name, ...(t < 0 ? {} : { team: t }), ts: net.now(), txt, st: 'wait' }; l.push(m); low = true; draw();
  const r = await net.ask('talk', { txt }); if (id !== mid || !l.includes(m)) return; if (r.error) { l = l.filter((x) => x !== m); if (!field.value) field.value = txt; draw(); list.insertAdjacentHTML('beforeend', `<p class="err" role="alert">${esc(r.error)}</p>`); list.scrollTop = 1e7; } else { if (l.some((x) => x.id === r.sent)) l = l.filter((x) => x !== m); else { m.id = r.sent; delete m.st; } draw(); }
}
/** Message rapide : un joueur le dit au-dessus de sa balle, un spectateur l'écrit dans le chat. */
export function quick(i: number) { if (H.team() < 0) void send(QUICK[i]); else { net.send('say', { i }); if (document.activeElement !== field) closeTalk(); } }
export function toggle(k: 'peek' | 'eyes') { opt[k] = !opt[k]; localStorage.setItem('ppl.talk', JSON.stringify(opt)); if (k === 'peek' && !opt.peek) hush(); draw(); layout(); H.changed(); }
function draw() {
  const n = H.dms(), eye = H.team() < 0, tg = (k: 'peek' | 'eyes', t: string) => `<button class="tg${opt[k] ? ' on' : ''}" data-a="tkopt:${k}" aria-pressed="${opt[k]}">${t}</button>`;
  const h = `<h2>Chat</h2><div class="grow">${tg('peek', 'Aperçus')}${tg('eyes', 'Spectateurs')}</div>${n === null ? '' : `<button data-a="dm" aria-label="Messages privés">${art('mail')}${n ? `<span class="dot">${n}</span>` : ''}</button>`}<button data-a="tkclose" aria-label="Masquer le chat">${icon('close')}</button>`, e = box.querySelector('header')!; if (e.innerHTML !== h) e.innerHTML = h;
  const q = box.querySelector('.qk')!, k = String(eye); if ((q as HTMLElement).dataset.k !== k) { (q as HTMLElement).dataset.k = k; q.innerHTML = (eye ? [0, 1, 3, 7] : [...QUICK.keys()]).map((i) => `<button data-a="say:${i}">${QUICK[i]}</button>`).join(''); }
  const top = list.scrollTop, a = shown(); list.innerHTML = a.length ? a.map((m, i) => { const me = mine(m), p = a[i - 1], first = !me && (!p || p.uid !== m.uid); return `<div class="mg${me ? ' me' : ''}${m.st ? ' ' + m.st : ''}${m.team === undefined ? ' sp' : ''}">${first ? who(m) : ''}<span>${esc(m.txt)}</span></div>`; }).join('') : '<p class="mute c">Aucun message pour l’instant.</p>'; list.scrollTop = low ? 1e7 : top;
}
