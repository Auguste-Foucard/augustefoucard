/**
 * Rangs : emblème, cadre de portrait et bouton Jouer, d'après les illustrations d'Auguste, redessinées dans le style du jeu (static/img/rangs).
 * Une apparence par palier de `TIERS` (progress.ts). Les petites tailles viennent d'une seule planche, déjà chargée ; les grandes, palier par palier, seulement quand on les voit.
 * Couches d'un grand emblème : effets derrière (e-x), pièce animée propre au rang (e-o), blason (e-b), reflet qui suit ses contours (e-g).
 */
declare const __IMG__: { rangs: string };
declare const __RANGS__: Record<'e' | 'x' | 'f' | 'b', (string | null)[]>;
const abs = (n: string) => `url(${new URL(n, document.baseURI).href})`, url = (k: 'e' | 'x' | 'f' | 'b', t: number) => { const n = __RANGS__[k][t]; return n ? abs(n) : 'none'; };
document.documentElement.style.setProperty('--rangs', abs(__IMG__.rangs));
/** Noms des rangs, montrés seulement au moment de la promotion. */
export const RANGS = ['Pierre brute', 'Acier', 'Émeraude', 'Améthyste', 'Rubis', 'Obsidienne', 'Obsidienne et or', 'Couronne ténébreuse', 'Saphir et platine', 'Phénix', 'Dragon de jade', 'Galaxie', 'Soleil royal', 'Diamant', 'Couronne suprême', 'Ascendant', 'Astral', 'Éclipse', 'Abysse', 'Néant', 'Spectre éternel', 'Souverain du Néant'];
const TOP = RANGS.length - 1, cap = (t: number) => Math.max(0, Math.min(TOP, t));
/** Rangs qui portent une pièce animée de plus : astres en orbite, couronne solaire, énergie ténébreuse. */
const ORBE = new Set([11, 15, 16, 17, 18, 19, 20, 21]);
export const emblem = (tier: number, c = '') => { const t = cap(tier); return `<e-mb class="emb t${t} ${c}" aria-hidden="true" style="--tx:${(t % 6) * 20}%;--ty:${(Math.floor(t / 6) * 100 / 3).toFixed(3)}%;--e:${url('e', t)};--x:${url('x', t)}"><e-x></e-x>${ORBE.has(t) ? '<e-o></e-o>' : ''}<e-b></e-b><e-g></e-g></e-mb>`; };
/** Habillage du bouton Jouer : bordure ornée du rang, reflet et lueurs qui courent dans la bordure. Le contenu et la taille du bouton ne changent jamais. */
export const parure = (tier: number) => { const t = cap(tier), n = t < 4 ? 0 : t < 8 ? 2 : t < 15 ? 4 : 6; return `<e-j aria-hidden="true" style="--b:${url('b', t)}"><e-p></e-p><e-r></e-r><e-h></e-h><e-h class="b"></e-h>${Array.from({ length: n }, (_, i) => `<e-s style="left:${[12, 88, 40, 66, 24, 78][i]}%;top:${[30, 62, 20, 76, 74, 24][i]}%;--z:${5 + (i % 3) * 2}px;animation-delay:-${(i * 0.73).toFixed(2)}s"></e-s>`).join('')}</e-j>`; };
/** Cadre de prestige `n` : celui du palier où il se gagne. */
export const cadre = (n: number) => `<e-f class="pfr f${n}" aria-hidden="true" style="--f:${url('f', n + 1)}"><e-l></e-l></e-f>`;
