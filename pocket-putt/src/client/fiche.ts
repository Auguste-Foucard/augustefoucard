/**
 * La fiche publique d'un joueur, la même partout : classement, recherche, partie, tournoi, résultats, replay, chat, joueurs connectés.
 * Elle vit dans sa propre couche, par-dessus l'écran en cours qu'elle ne redessine jamais : la fermer rend cet écran tel qu'il était.
 * Pendant une partie, elle s'ouvre en petit sous le tableau de marque ; le jeu continue derrière.
 */
import { net } from './net.ts';
import { icon } from './icons.ts';
import { art } from './art.ts';
import { face } from './photo.ts';
import { qui } from './qui.ts';
import { framed } from './prestige.ts';
import { emblem } from './emblem.ts';
import { flamme } from './flamme.ts';
import { status, titre } from './titre.ts';
import { tierOf } from '../shared/progress.ts';
import { BALL, UNIQUE, RARITIES } from '../shared/data.ts';
type Any = Record<string, any>;
export interface Host {
  me(): string; ami(uid: string): Any | undefined; /** partie en cours : la fiche s'ouvre en petit */ jeu(): boolean; /** libre d'inviter ou d'aller regarder quelqu'un */ libre(): boolean; /** mon salon a une place pour lui */ salon(uid: string): boolean;
  color(team: number): string; balle(id: string, n: number, large?: boolean): string; jauge(k: 'pow' | 'pre', v: number): string; cinq(rec: Any[]): string; /** page complète : stats, matchs, replays */ page(d: Any): string; films(uid: string): void; paint(e: HTMLElement): void; toast(t: string, bad?: boolean): void; mode: Record<string, string>;
}
interface Vue { /** identifiant, ou `*Pseudo` pour un joueur virtuel */ id: string; d: Any | null; tout?: Any; /** dans la partie en cours */ team?: number; slot?: string; grand?: boolean; top: number; /** choix dépliés */ inv?: boolean; why?: boolean; sure?: string; err?: string }
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!), fmt = (n: number) => n.toLocaleString('fr-FR'), nth = (n: number) => (n === 1 ? '1er' : fmt(n) + 'e');
const btn = (a: string, t: string, c = '', ic = '') => `<button class="btn ${c}" data-a="${a}">${ic ? icon(ic) : ''}<span>${t}</span></button>`;
const LIRE = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5l11 7-11 7z"/></svg>';
export const MOTIFS: [string, string][] = [['pseudo', 'Pseudo ou photo'], ['messages', 'Messages'], ['triche', 'Triche'], ['autre', 'Autre']];

let H: Host, pile: Vue[] = [], root: HTMLElement | null = null, html = '', vu: Vue | null = null;
const cache = new Map<string, Any>();
export const init = (h: Host) => { H = h; setInterval(() => { if (pile.length && !document.hidden && !pile.at(-1)!.tout) void charge(pile.at(-1)!); }, 20000); };
export const ouverte = () => pile.length > 0;
const petit = (v: Vue) => H.jeu() && !v.grand;

/** `base` : ce que l'on sait déjà de lui (une place de la partie en cours). Toucher deux fois le même portrait referme la fiche. */
export function ouvrir(id: string, o: { base?: Any; team?: number; slot?: string } = {}) {
  const v0 = pile.at(-1); if (v0 && v0.id === id && !v0.tout) { if (o.slot !== undefined) fermer(); return; }
  if (o.slot !== undefined) pile = []; garde(); const v: Vue = { id, d: cache.get(id) ?? o.base ?? null, team: o.team, slot: o.slot, top: 0 }; if (o.base && v.d !== o.base) v.d = { ...v.d, gr: o.base.gr }; pile.push(v); if (pile.length > 8) pile.shift(); maj(); void charge(v, o.base);
}
async function charge(v: Vue, base?: Any) {
  const bot = v.id[0] === '*', r = await net.ask('card', bot ? { bot: v.id.slice(1) } : { uid: v.id }); if (!pile.includes(v)) return;
  if (r.error) { if (!v.d) { pile = pile.filter((x) => x !== v); if (pile.length) maj(); else vide(); H.toast(String(r.error), true); } return; }
  const d = base && bot ? { ...r, ...base } : { ...r, ...(v.d?.gr && !r.rank ? { gr: v.d.gr } : {}) }; if (!bot) { cache.set(v.id, d); if (cache.size > 60) cache.delete(cache.keys().next().value!); } v.d = d; maj();
}
/** Un ami a changé d'état, une demande a été traitée : la fiche ouverte se met à jour. */
export const frais = () => { const v = pile.at(-1); if (v && !v.tout) void charge(v); };
const garde = () => { const v = pile.at(-1), b = root?.querySelector('.fd'); if (v && b) v.top = b.scrollTop; };
/** Referme la fiche du dessus : on retrouve la précédente, ou l'écran d'où l'on vient. */
export function fermer() { const v = pile.at(-1); if (v?.grand && !v.tout && H.jeu() && v.slot !== undefined) { pile = []; vide(); return; } pile.pop(); if (pile.length) maj(); else vide(); }
export function toutFermer() { if (!pile.length) return; pile = []; vide(); }
function vide() { root?.remove(); root = null; html = ''; vu = null; }
/** Mise de côté le temps d'un replay. */
export const range = () => { garde(); const p = pile; pile = []; vide(); return p; };
export const reprend = (p: unknown) => { pile = p as Vue[]; if (pile.length) { maj(); frais(); } };

/** Redessine si quelque chose a changé, à la même hauteur de lecture. */
export function maj() {
  const v = pile.at(-1); if (!v) return; const p = petit(v), h = !v.d ? '<p class="mute c">Chargement…</p>' : v.tout ? H.page(v.tout) : p ? mini(v) : fiche(v), cls = p ? 'mini' : 'fiche', k = cls + h; if (k === html && vu === v) return;
  const neuf = !root || root.className !== cls, top = vu === v && !neuf ? root!.querySelector('.fd')?.scrollTop ?? 0 : v.top; html = k; vu = v;
  if (neuf) { root?.remove(); root = document.createElement('div'); root.id = 'fiche'; root.className = cls; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Profil du joueur'); if (!p) root.dataset.a = 'fclose'; document.querySelector('#toasts')!.before(root); }
  root!.style.setProperty('--c', H.color(v.team ?? 0)); root!.innerHTML = `<div data-stop><button class="x" data-a="fclose" aria-label="${pile.length > 1 ? 'Revenir' : 'Fermer'}">${icon('close')}</button><div class="${p ? 'in ' : ''}fd">${h}</div></div>`; root!.querySelector('.fd')!.scrollTop = top; H.paint(root!);
}

const box = (n: string, v: string | number, c = '') => `<div class="${c}"><small>${n}</small><span>${v}</span></div>`;
/** Petite fiche, sous le tableau de marque, à la couleur de l'équipe. */
function mini(v: Vue): string {
  const d = v.d!, gr = d.rank?.rating ?? d.gr ?? 1000, n = (d.wins ?? 0) + (d.losses ?? 0);
  return `<div class="star num"><span>${art('wstar')}<b>${d.lvl}</b></span>${d.xp === undefined ? '' : `<i><u style="width:${Math.round(d.xp * 100)}%"></u></i>`}</div><div class="tri2">${H.balle(BALL.has(d.ball) ? d.ball : 'atlas', 110)}${framed(d.pres, face(sans(d), '#fff', 'xl'))}${emblem(tierOf(gr))}</div><h2 data-fit>${esc(d.name)}</h2>${titre(d.title)}${d.uid ? '' : '<p>Joueur virtuel</p>'}
  <div class="mt num">${box('Classement', `${emblem(tierOf(gr))}${fmt(gr)}`, d.st || d.rank ? '' : 'all')}${d.rank ? box('Réussite', n ? pct(d) : '–') : ''}${d.st ? box('Force', d.st.pow) + box('Précision', d.st.pre) : ''}${d.games === undefined ? '' : `<div class="all"><small>Tournois, victoires, trous en un</small><span>${art('cup')}${fmt(d.tours)}</span><span>${icon('check')}${fmt(d.wins)}</span><span>${art('flag')}${fmt(d.hio)}</span></div>`}</div>${d.rec?.length ? H.cinq(d.rec) : ''}${lienAmi(d, 'w sm')}${d.rank ? '<button class="lnk" data-a="fgrand">Voir toute la fiche</button>' : ''}`;
}
const pct = (d: Any) => Math.round((100 * d.wins) / (d.wins + d.losses)) + ' %', sans = (d: Any) => ({ ...d, name: undefined, pres: undefined });
const lienAmi = (d: Any, c: string) => (d.rel === 'none' ? btn('befriend:' + d.uid, 'Ajouter en ami', 'sun ' + c, 'plus') : d.rel === 'ask' ? btn(`answer:${d.uid}:1`, 'Accepter sa demande', 'sun ' + c, 'check') : d.rel === 'wait' ? '<p class="mute c dja">Demande d’ami envoyée.</p>' : '');
/** Ce que je peux faire avec lui, selon ses réglages, son état et le mien. Le plus utile d'abord. */
function actions(v: Vue): string {
  const d = v.d!, u = d.uid, n = d.now, ami = d.rel === 'ok', l: string[] = []; if (d.rel === 'me') return ''; if (d.rel === 'bloc') return `<div class="row fca">${btn('debloque:' + u, 'Débloquer', 'glass grow')}</div><p class="mute c">Tu as bloqué ce joueur.</p>`;
  const la = H.libre(), dispo = d.inv && (n?.st === 'free' || (ami && n?.st === 'off' && n.nt));
  if (n?.live && la) l.push(btn('watch:' + u, 'Observer', 'blue grow', 'eye')); else if (n?.code && la) l.push(btn('accept:' + n.code, 'Rejoindre', 'blue grow')); else if (dispo && H.salon(u)) l.push(btn('finv:' + u, 'Inviter dans mon salon', 'sun grow')); else if (dispo && la) l.push(`<button class="btn ${v.inv ? 'glass' : 'sun'} grow" data-a="fplus:inv" aria-expanded="${!!v.inv}"><span>Inviter à jouer</span></button>`);
  if (ami) { const un = H.ami(u)?.un ?? 0; l.push(btn('dm:' + u, un ? `Messages (${un})` : 'Message', 'blue grow', 'chat')); }
  const a = lienAmi(d, 'grow'); if (a.startsWith('<button')) l.push(a);
  return `${l.length ? `<div class="row fca">${l.join('')}</div>` : ''}${v.inv && dispo && la ? `<div class="row fca">${btn(`playwith:${u}:duel`, 'L’affronter', 'sun grow sm')}${btn(`playwith:${u}:duo`, 'Faire équipe', 'sun grow sm')}${d.avec ? btn('rematch:' + u, 'Revanche', 'red grow sm') : ''}</div>` : ''}${d.rel === 'wait' ? a : ''}`;
}
const PLACE = (d: Any) => (d.n ? `${nth(d.n)} mondial` : '');
function fiche(v: Vue): string {
  const d = v.d!, gr = d.rank?.rating ?? d.gr ?? 1000, b = BALL.get(d.ball) ?? BALL.get('atlas')!, n = (d.wins ?? 0) + (d.losses ?? 0), t = (x: string | number, k: string, c = '') => `<div${c ? ` class="${c}"` : ''}><b>${x}</b>${k}</div>`;
  const res = (x: Any) => `<div class="li l5"><b class="wl ${x.win ? 'w' : ''}">${x.win ? 'V' : 'D'}</b><div class="grow"><b>${H.mode[x.mode]} ${x.a}–${x.b}</b><small>contre ${(x.vl ?? []).map((o: Any) => qui(o, 'span')).join(', ')}</small></div>${x.d === null ? '' : `<b class="num ${x.d < 0 ? 'neg' : x.d ? 'posi' : ''}">${x.d > 0 ? '+' : ''}${x.d}</b>`}${x.f && H.libre() ? `<button class="pm" data-a="film:${x.f}" aria-label="Revoir cette partie">${LIRE}</button>` : ''}</div>`;
  return `<div class="fic"><div class="fch">${framed(d.pres, face(sans(d), '', 'xl'))}<div class="grow"><h2 data-fit>${esc(d.name)}</h2>${titre(d.title)}<p class="fnv">${art('wstar')}Niveau ${d.lvl}</p>${d.uid ? (d.now && d.rel !== 'me' ? status(d.now) : '') : '<p class="mute">Joueur virtuel</p>'}</div></div>
  ${d.uid ? actions(v) : ''}
  <div class="fdeux"><div><i>${emblem(tierOf(gr))}</i><b class="cr num">${fmt(gr)}</b><small>${PLACE(d) || 'Classement'}</small>${d.rank ? `<small class="num">Record ${fmt(d.rank.peak)}</small>` : ''}</div><div class="${b.solo ? 'bln uni' : ''}" style="--c:${RARITIES[b.rar].color}"><i>${H.balle(b.id, 320, true)}</i><b>${esc(b.name)}</b><small class="rn">${RARITIES[b.solo ? UNIQUE : b.rar].name}</small></div></div>
  ${d.st ? `<div class="pane2">${H.jauge('pow', d.st.pow)}${H.jauge('pre', d.st.pre)}</div>` : ''}
  ${d.rank ? `<div class="tiles">${t(fmt(d.wins), 'victoires')}${t(fmt(d.losses), 'défaites')}${t(n ? pct(d) : '–', 'réussite')}${t(d.rank.streak > 1 ? flamme(d.rank.streak) : Math.max(0, d.rank.streak), 'série actuelle')}${t(Math.max(d.rank.best ?? 0, d.rank.streak), 'record de série')}${t(fmt(d.tours), 'tournois gagnés')}</div>` : ''}
  ${d.last?.length ? `<h3 class="cap">Trois dernières parties</h3>${d.last.map(res).join('')}` : d.clos ? '<p class="mute c">Ce joueur réserve ses parties à ses amis.</p>' : !d.uid && d.rec?.length ? H.cinq(d.rec) : ''}
  ${d.uid && d.now && !d.clos && !H.jeu() ? btn('ftout:' + d.uid, 'Matchs et replays', 'glass w') : ''}${d.uid && d.rel !== 'me' ? pied(v) : ''}</div>`;
}
/** En bas et discret : retirer, signaler, bloquer. Chacun demande une confirmation. */
function pied(v: Vue): string {
  const d = v.d!, l = (a: string, t: string) => `<button class="lnk" data-a="${a}">${t}</button>`;
  if (v.why) return `<h3 class="cap">Pourquoi le signaler ?</h3><div class="fwhy">${MOTIFS.map(([k, t]) => btn(`fsig:${k}`, t, 'glass sm')).join('')}</div><p class="c">${l('fplus:why', 'Annuler')}</p>`;
  return `<p class="fpied">${d.rel === 'ok' ? l('fretire', v.sure === 'ami' ? 'Confirmer le retrait ?' : 'Retirer de mes amis') : ''}${l('fplus:why', 'Signaler')}${d.rel === 'bloc' ? '' : l('fbloque', v.sure === 'bloc' ? 'Confirmer le blocage ?' : 'Bloquer')}</p>`;
}

/** Gestes propres à la fiche. */
export const gestes = {
  fclose() { fermer(); }, fgrand() { const v = pile.at(-1); if (v) { v.grand = true; v.top = 0; maj(); } },
  fplus(k: string) { const v = pile.at(-1); if (!v) return; if (k === 'inv') v.inv = !v.inv; else v.why = !v.why; v.sure = undefined; maj(); if (v.why) root?.querySelector('.fwhy')?.scrollIntoView({ block: 'nearest' }); },
  async ftout(u: string) { garde(); const r = await net.ask('profile', { uid: u }); if (r.error) return H.toast(String(r.error), true); if (pile.at(-1)?.id !== u) return; pile.push({ id: u, d: r, tout: r, top: 0 }); H.films(u); maj(); },
  async finv(u: string) { const r = await net.ask('invite', { uid: u }); H.toast(r.error ? String(r.error) : 'Invitation envoyée.', !!r.error); },
  async fretire() { const v = pile.at(-1); if (!v) return; if (v.sure !== 'ami') { v.sure = 'ami'; return maj(); } v.sure = undefined; await net.ask('unfriend', { uid: v.id }); void charge(v); },
  async fbloque() { const v = pile.at(-1); if (!v) return; if (v.sure !== 'bloc') { v.sure = 'bloc'; return maj(); } v.sure = undefined; const r = await net.ask('block', { uid: v.id }); H.toast(r.error ? String(r.error) : `${v.d?.name} est bloqué.`, !!r.error); void charge(v); },
  async debloque(u: string) { const r = await net.ask('block', { uid: u, on: false }); if (r.error) H.toast(String(r.error), true); frais(); },
  async fsig(k: string) { const v = pile.at(-1); if (!v) return; const r = await net.ask('report', { uid: v.id, why: k }); v.why = false; H.toast(r.error ? String(r.error) : 'Merci, ton signalement est envoyé.', !!r.error); maj(); },
};
