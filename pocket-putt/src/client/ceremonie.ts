/**
 * Fin d'un tournoi ou d'une Ligue : le classement entier, ma place atteinte marche après marche, puis mes gains.
 * Rien n'est inventé : une place encore en jeu reste vide jusqu'à ce que son match soit joué.
 */
import { art } from './art.ts';
import { buzz, sfx } from './audio.ts';
import { celebrate, stopFx } from './fx.ts';
import { face } from './photo.ts';
import { framed } from './prestige.ts';
import { bot, type Fiche } from './recherche.ts';
import { ligTable, type LigPair } from '../shared/ligue.ts';

interface Entree { name: string; uids: string[]; r: number; l: Fiche[] }
interface Vue { id: string; lig?: boolean; done: boolean; entries: Entree[]; stages: LigPair[][] }
interface Rang { /** place : 1, 2, 3, 5, 9 */ at: number; l: Entree[]; /** places encore en jeu */ reste: number; pts?: number }

const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!), nap = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms)), calm = matchMedia('(prefers-reduced-motion:reduce)');
const nth = (n: number) => (n === 1 ? '1<sup>er</sup>' : `${n}<sup>e</sup>`);

/** Le classement, d'après les matchs joués ; ma place est celle donnée par le serveur avec mes gains. */
export function rangs(t: Vue, moi: string, place: number): Rang[] {
  const me = t.entries.findIndex((e) => e.uids.includes(moi));
  if (t.lig) return ligTable(t.stages, (e) => t.entries[e].r).map((r, i) => ({ at: i + 1, l: [t.entries[r.e]], reste: 0, pts: r.pts }));
  const n = t.entries.length, out: Rang[] = [{ at: 1, l: [], reste: 1 }]; for (let k = 1; k < n; k *= 2) out.push({ at: k + 1, l: [], reste: k });
  const met = (at: number, e: number) => { const r = out.find((x) => x.at === at)!; if (!r.l.includes(t.entries[e])) { r.l.push(t.entries[e]); r.reste--; } };
  if (me >= 0) met(place, me); // d'abord moi : en tête de ma ligne
  t.stages.forEach((s, k) => { for (const p of s) if (p.win >= 0) { const w = p.win ? p.b : p.a, x = p.win ? p.a : p.b; if (x !== me) met(n / 2 ** (k + 1) + 1, x); if (s.length === 1 && w !== me) met(1, w); } });
  return out;
}

let open: { t: Vue; moi: string; place: number; root: HTMLElement; fin: () => void; /** tout est affiché */ vu?: boolean; /** le joueur n'attend pas la fin */ vite?: boolean } | null = null;
const puce = (e: Entree, seul: boolean, moi: string) => `<span class="ce${e.uids.includes(moi) ? ' moi' : ''}"><span class="cf">${e.l.map((f) => `<u>${face({ ...f, pres: undefined }, '#fff')}${bot(f)}</u>`).join('')}</span>${seul ? `<b>${esc(e.uids.includes(moi) && e.l.length < 2 ? 'Toi' : e.name)}</b>` : ''}</span>`;
const dedans = (r: Rang, moi: string) => `<strong>${nth(r.at)}</strong><div>${r.l.map((e) => puce(e, r.l.length + r.reste < 3, moi)).join('')}${'<i class="jeu"></i>'.repeat(r.reste)}</div>${r.pts === undefined ? (r.reste ? '<em>en jeu</em>' : '') : `<em class="num">${r.pts} pt${r.pts > 1 ? 's' : ''}</em>`}`;

/** Un match du tableau vient de finir pendant que l'écran est ouvert : sa place se remplit. */
export function suite(t: Vue) {
  const o = open; if (!o || !o.root.isConnected || o.t.id !== t.id) return; o.t = t;
  for (const r of rangs(t, o.moi, o.place)) { const e = o.root.querySelector<HTMLElement>(`[data-at="${r.at}"]`), h = dedans(r, o.moi); if (e && e.dataset.h !== cle(r)) { e.dataset.h = cle(r); e.innerHTML = h; } }
}
const cle = (r: Rang) => r.l.map((e) => e.name).join() + r.reste + (r.pts ?? '');

/** Un toucher montre tout de suite la fin de l'animation, le suivant referme l'écran. */
export function passer() {
  const o = open; if (!o) return; if (!o.vu) { o.vite = true; o.root.classList.add('vite'); return; }
  open = null; stopFx(); o.root.remove(); o.fin();
}

export function ceremonie(t: Vue, place: number, gains: string, me: { id: string; p: Record<string, any> }, pied: string, fin: () => void) {
  const l = rangs(t, me.id, place), E = t.entries.find((e) => e.uids.includes(me.id)), duo = (E?.l.length ?? 1) > 1, un = place === 1, n = t.entries.length, over = document.querySelector('#over') as HTMLElement;
  const titre = un ? (t.lig ? 'Ligue gagnée !' : duo ? 'Champions !' : 'Champion !') : place === 2 && !t.lig ? (duo ? 'Finalistes' : 'Finaliste') : `${place}e sur ${n}`;
  const moi = (E?.l ?? []).map((f) => `<span>${framed(f.pres, face(f, '#fff'))}</span>`).join('');
  over.innerHTML = `<div class="cer rg${Math.min(place, 5)}${duo ? ' d2' : ''}" data-a="cer"><div class="ch"><div class="ray"></div>${un ? `<div class="cup">${art('cup')}</div>` : ''}<div class="mo">${un ? `<div class="cou">${art('crown')}</div>` : ''}${moi}${un ? '' : `<strong class="med">${nth(place)}</strong>`}</div></div><h1>${titre}</h1><div class="cl">${l.map((r) => `<div class="cr2" data-at="${r.at}">${dedans(r, me.id)}</div>`).join('')}</div><div class="cg">${gains}</div>${pied}</div>`;
  const root = over.firstElementChild as HTMLElement; for (const r of l) root.querySelector<HTMLElement>(`[data-at="${r.at}"]`)!.dataset.h = cle(r); open = { t, moi: me.id, place, root, fin }; void joue(open, me.p.victory ?? 'confettis');
}
/** Le classement se dévoile du bas vers le haut : la lumière monte jusqu'à ma place, et s'y pose. */
async function joue(o: NonNullable<typeof open>, fete: string) {
  const ici = () => open === o && o.root.isConnected, pas = async (ms: number) => { for (let k = 0; k < ms && !o.vite && !calm.matches; k += 40) await nap(40); }, rows = [...o.root.querySelectorAll<HTMLElement>('.cr2')].reverse(), un = o.place === 1;
  await pas(350); let lu: HTMLElement | null = null, arrive = false;
  for (const e of rows) { if (!ici()) return; e.classList.add('on'); if (!arrive) { lu?.classList.remove('lu'); e.classList.add('lu'); lu = e; sfx('drop', 0.45); } if (Number(e.dataset.at) === o.place) { arrive = true; await pas(260); if (!ici()) return; e.classList.remove('lu'); e.classList.add('pose'); sfx('friend'); buzz(15); await pas(420); } else await pas(arrive ? 130 : 300); }
  if (!ici()) return; o.root.classList.add('sacre'); if (un) { celebrate(fete); sfx('level'); buzz(50); } else sfx('coin'); await pas(un ? 1150 : 600);
  if (!ici()) return; o.root.classList.add('butin'); await pas(450); if (!ici()) return; o.root.classList.add('pret'); setTimeout(() => { o.vu = true; }, o.vite ? 350 : 0);
}
