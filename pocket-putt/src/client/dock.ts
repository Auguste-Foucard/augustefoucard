/**
 * Les cartes pendant la partie. Toucher une carte ne fait que l'afficher ; l'activer est toujours un second geste, sur un autre bouton.
 * Le panneau est petit, sous le tableau de marque ou en bas, du côté opposé à la balle : toucher le terrain le referme.
 */
import { cardTint, POWERS, RARITIES, type PowerId } from '../shared/data.ts';
import { icon } from './icons.ts';
const $ = (s: string) => document.querySelector(s) as HTMLElement;
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const hex = (id: PowerId, c = '') => `<span class="hex ${c}" style="color:${POWERS[id].color}"><i>${icon(id)}</i></span>`;
/** Une carte jouée pendant cette partie. */
export interface Played { s: number; id: PowerId; name: string; c: string }
/** Ce que le panneau montre : une carte, la mienne (`k` : son emplacement) ou non, ou les dernières cartes jouées. */
export interface View { id?: PowerId; k?: number; /** durée restante, en clair */ left?: string; /** refus du serveur ou raison de ne pas pouvoir l'activer */ note?: string; /** peut être activée maintenant */ can?: boolean; /** engagée pour ce tir, et de quel côté */ on?: boolean; side?: number; list?: Played[]; more?: boolean; /** où en est ma carte */ st?: Etat }
/** Les quatre états d'une carte, les mêmes partout : boutons, tableau de marque et panneau. */
export type Etat = 'libre' | 'prepa' | 'active' | 'finie';
export const ETAT: Record<Etat, string> = { libre: 'Disponible', prepa: 'En préparation', active: 'Active', finie: 'Consommée' };
const act = (d: string, t: string, c = '') => `<button class="btn ${c}" data-d="${d}"><span>${t}</span></button>`, x = `<button class="dx" data-d="x" aria-label="Fermer">${icon('close')}</button>`;
/** `low` : en bas de l'écran. */
export function paintDock(v: View | null, low: boolean) {
  const e = $('#dock'); e.className = v ? (low ? 'on low' : 'on') : ''; if (!v) { e.innerHTML = ''; return; }
  if (v.list) { e.innerHTML = `<div class="dk"><div class="dh"><b>Dernières cartes</b>${x}</div>${v.list.map((p, i) => `<button class="dkl" data-d="h:${i}">${hex(p.id)}<b>${POWERS[p.id].name}</b><em style="--t:${p.c}">${esc(p.name)}</em></button>`).join('')}</div>`; return; }
  const id = v.id!, q = POWERS[id], go = v.k === undefined ? '' : v.on ? act('off', 'Annuler', 'glass') : !v.can ? '' : q.when === 'fly' ? '' : q.pick === 'side' ? act('go:-1', '◀ Ce tir, à gauche', 'sun') + act('go:1', 'Ce tir, à droite ▶', 'sun') : q.pick === 'spot' ? act('spot', 'Choisir l’endroit', 'sun') : act('go:1', q.when === 'next' ? 'Utiliser pour ce tir' : 'Activer maintenant', 'sun');
  const side = v.on && q.pick === 'side' ? (v.side! < 0 ? ' Courbe à gauche.' : ' Courbe à droite.') : '';
  e.innerHTML = `<div class="dk" style="--c:${cardTint(id)}"><div class="dh">${hex(id)}<div><b>${q.name}</b><small>${RARITIES[q.rar].name}</small></div>${v.st ? `<u class="et ${v.st}">${ETAT[v.st]}</u>` : ''}${v.more ? `<button class="dx" data-d="hist" aria-label="Dernières cartes jouées">${icon('clock')}</button>` : ''}${x}</div><p>${q.desc}</p><p class="mute">${v.left ? `<b>${v.left}</b>` : `${q.dur} ${q.cond}`}</p>${v.note ? `<p class="no">${esc(v.note)}</p>` : v.on ? `<p class="yes">Active pour ce tir.${side} Tu peux encore l’annuler avant de tirer.</p>` : v.k !== undefined && v.can && q.when === 'fly' ? '<p class="yes">Son bouton apparaîtra dès que ta balle roulera.</p>' : ''}${go ? `<div class="row">${go}</div>` : ''}</div>`;
}
/** Pose d'une carte : un simple bandeau, le terrain reste libre. */
export function paintSpot(id: PowerId, state: 'none' | 'ok' | 'bad', say: string, low: boolean) {
  const e = $('#dock'); e.className = low ? 'on low' : 'on'; e.innerHTML = `<div class="dk thin" style="--c:${cardTint(id)}"><div class="dh">${hex(id)}<b class="${state === 'bad' ? 'no' : ''}">${esc(say)}</b></div><div class="row">${act('x', 'Annuler', 'glass')}<button class="btn sun" data-d="ok" ${state === 'ok' ? '' : 'disabled'}><span>${id === 'portail' ? 'Me téléporter' : 'Poser ici'}</span></button></div></div>`;
}
/** Une carte vient d'être jouée par quelqu'un : avatar, carte, effet en une ligne. Toucher l'avis ouvre sa description. */
export function paintNote(p: Played | null, face: string, low: boolean, i: number) { const e = $('#atv'); e.className = low ? 'low' : ''; e.innerHTML = p ? `<button class="atv a${POWERS[p.id].rar}" data-d="h:${i}" style="--t:${p.c};--c:${cardTint(p.id)}">${face}${hex(p.id)}<span><b><em>${esc(p.name)}</em> ${POWERS[p.id].name}</b><small>${POWERS[p.id].say}</small></span></button>` : ''; }
/** Cartes à déclencher pendant que ma balle roule : de gros boutons, sous le pouce. */
export function paintFly(l: { k: number; id: PowerId }[], left: boolean) {
  const e = $('#fly'), b = (k: number, id: PowerId, s: number, t = '') => `<button data-f="${k}:${s}" style="--c:${POWERS[id].color}" aria-label="${POWERS[id].name}${t ? (s < 0 ? ' à gauche' : ' à droite') : ''}">${t ? `<u>${t}</u>` : ''}${hex(id)}<b>${POWERS[id].name}</b></button>`;
  e.className = left ? 'left' : ''; e.innerHTML = l.map(({ k, id }) => (POWERS[id].pick === 'side' ? b(k, id, -1, '◀') + b(k, id, 1, '▶') : b(k, id, 1))).join('');
}
