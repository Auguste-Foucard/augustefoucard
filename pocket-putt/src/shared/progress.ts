/** Progression, économie et classement. Fonctions pures, appelées uniquement par le serveur (le client s'en sert pour afficher). */
import { CHEST_TITLES, earn, NIVEAUX, TITLES } from './titres.ts';
import { BALL_A, BALL_B, saison, TITLE_AT } from './saisons.ts';
import { CLASSICS, COURSES } from './courses.ts';
import { COMMON_SET as SET, BALL, BALL_MAX, ELEMENT, EPIC, LEGEND, MAX_STAT, MOVED, POWER_IDS, CARD_CAP, CARD_PACK, POWERS, precious, RARITIES, STATS, statCost, PRICE, THEMES, type Ball, type PowerId, type Stat, type StatLevels } from './data.ts';

export interface MissionState { id: string; n: number; got: boolean }
export interface SeasonRow { season: number; ladder: string; rating: number; /** meilleur rang de la saison */ peak: number; w: number; l: number; /** place mondiale à la fin, et nombre de joueurs */ n?: number; tot?: number; /** balles et titre gagnés */ won?: string[]; title?: string; /** gains, tant que le joueur n'a pas vu son bilan */ g?: Gains }
export interface Profile { /** dernière note de mise à jour lue */ news?: string; /** semaine du dernier événement annoncé */ semvu?: number; /** cadeaux de fête déjà reçus */ fetes?: string[]; /** réservé à ses amis : l'inviter (i), regarder ses parties et replays (w) */ priv?: { i?: 1; w?: 1 };
  v: number; coins: number; gems: number; xp: number; /** améliorations de Force et Précision (0 à 20) */ up: StatLevels;
  balls: Record<string, { lvl: number; cards?: number }>; /** éclats : la monnaie d'amélioration des balles, tirée des doublons */ shards: number; /** coffres ouverts depuis la dernière balle épique, puis légendaire */ pity: [number, number]; /** victoires en 3v3 depuis le dernier butin d'équipe */ crew: number; /** version de la photo de profil, 0 = aucune ; jour et nombre de changements */ photo: number; shots: [number, number];
  ball: string; avatar: string; avatars: string[]; title: string; titles: string[]; /** titres gagnés, pas encore révélés */ fresh: string[]; /** exploits accomplis, en attente d'être remis */ due?: string[]; /** compteurs des titres secrets */ odd: Record<string, number>; /** titres de niveau d'avant la 5.5 déjà remis */ tl: number; /** dernière présence, en ms */ on?: number;
  /** les deux atouts équipés */ powers: PowerId[]; /** cartes d'atout découvertes */ cards: PowerId[]; /** cartes restantes de chaque atout */ stock: Partial<Record<PowerId, number>>; /** coffres d'affilée sans balle */ nob: number; chests: number[]; login: { day: number; streak: number };
  missions: { day: number; d: MissionState[]; week: number; w: MissionState[] };
  ach: Record<string, number>;
  tot: { games: number; wins: number; losses: number; rounds: number; fins: number; time: number; shots: number; hio: number; water: number; bounces: number; tours: number; tourWins: number; duo: number; dailies: number; streak: number; best: number; quits: number };
  best: Record<string, { t: number; s: number }>;
  partners: Record<string, { name: string; n: number; w: number }>;
  seasons: SeasonRow[]; /** meilleur rang de la saison en cours */ sp?: { n: number; peak: number };
  /** Apparence d'événement portée par-dessus la balle équipée ('' = aucune). */ skin: string; /** a commencé sa dernière partie : l'autre commencera la suivante */ led?: boolean;
  victory: string; victories: string[];
  /** prestige : rang permanent, 0 à 20 */ pres: number;
  ev: Record<string, { pts: number; m: Record<string, number>; got: string[] }>; /** événement de la semaine */ sem?: { w: number; pts: number; n: number; won: number; got: number };
}
/** Au plus tard un coffre sur trois contient une carte d'atout ; le tout premier en contient toujours une. */
export const freshProfile = (): Profile => ({
  v: 4, shards: 0, pity: [0, 0], crew: 0, photo: 0, shots: [0, 0], coins: 200, gems: 5, xp: 0, up: { pow: 0, pre: 0 },
  balls: { atlas: { lvl: 1 } }, ball: 'atlas', avatar: 'balle', avatars: ['balle', 'soleil', 'vague', 'feuille'], title: 'Apprenti', titles: ['Apprenti'], fresh: [], odd: {}, tl: 1,
  powers: ['impulsion', 'rebond'], cards: ['impulsion', 'rebond'], stock: { impulsion: 5, rebond: 6 }, nob: 9, chests: [0], login: { day: 0, streak: 0 }, missions: { day: 0, d: [], week: 0, w: [] }, ach: {},
  tot: { games: 0, wins: 0, losses: 0, rounds: 0, fins: 0, time: 0, shots: 0, hio: 0, water: 0, bounces: 0, tours: 0, tourWins: 0, duo: 0, dailies: 0, streak: 0, best: 0, quits: 0 },
  best: {}, partners: {}, seasons: [], skin: '', victory: 'confettis', victories: ['confettis'], pres: 0, ev: {},
});
/** Réserve offerte pour chaque atout débloqué avant que les cartes soient comptées. */
const OLD_GIFT: Partial<Record<PowerId, number>> = { ancrage: 8, prisme: 4, protection: 12, impulsion: 8, huile: 2, rebond: 12, assistance: 4, retour: 8, bouclier: 12 };
/** Une mise à jour du jeu ajoute des champs mais ne retire jamais rien : les valeurs enregistrées priment toujours. */
/** Les neuf premiers atouts du jeu, dans leur ordre d'origine : ce que les très anciens profils pouvaient avoir. */
const FIRST: PowerId[] = ['ancrage', 'prisme', 'protection', 'impulsion', 'huile', 'rebond', 'assistance', 'retour', 'bouclier'];
export function hydrate(raw: Partial<Profile> & { stats?: Record<string, number>; trail?: string; trails?: string[] }): Profile {
  const f = freshProfile(), old = !raw.up && raw.stats ? convert(raw.stats) : null;
  const p: Profile = { ...f, ...raw, ...(old ? { coins: (raw.coins ?? f.coins) + old.coins } : {}), up: { ...f.up, ...old?.up, ...raw.up }, tot: { ...f.tot, ...raw.tot }, login: { ...f.login, ...raw.login }, missions: { ...f.missions, ...raw.missions } };
  // Avant les cartes, les atouts se débloquaient par niveau : chacun garde tous ceux qu'il avait déjà.
  if (!raw.cards) p.cards = FIRST.filter((id) => POWERS[id].lvl <= levelOf(p.xp).lvl || p.powers.includes(id));
  // Les cartes ne sont plus illimitées : chaque carte déjà possédée devient une réserve de départ.
  p.stock = { ...(raw.stock ?? Object.fromEntries(p.cards.map((id) => [id, OLD_GIFT[id] ?? 1]))) };
  // Une seule carte précieuse équipée : la seconde retourne dans la réserve, sans rien perdre.
  if (p.powers.filter(precious).length > 1) { const k = p.powers.findIndex((id, i) => i > 0 && precious(id)), to = [...p.cards, ...POWER_IDS].find((id) => !precious(id) && !p.powers.includes(id) && (p.stock[id] ?? 0) > 0) ?? POWER_IDS.find((id) => !precious(id) && !p.powers.includes(id))!; p.powers = p.powers.map((id, i) => (i === k ? to : id)) as Profile['powers']; }
  // Avant la 5.5, presque chaque niveau donnait un titre : ceux qui étaient acquis sont remis une dernière fois, sans annonce.
  if (!raw.tl) p.titles = [...new Set([...p.titles, ...Object.keys(NIVEAUX).filter((l) => Number(l) <= levelOf(p.xp).lvl).map((l) => NIVEAUX[Number(l)])])];
  // Les nouveaux titres de niveau sont donnés à ceux qui y sont déjà ; une ancienne animation de victoire gagnée à Noël devient un titre.
  p.titles = [...p.titles]; p.fresh = [...p.fresh]; p.odd = { ...p.odd }; const lvl = levelOf(p.xp).lvl; for (const t of [...Object.keys(TITLES).filter((l) => Number(l) <= lvl).map((l) => TITLES[Number(l)]), ...p.victories.map((v) => ({ xneige: 'Bonhomme de neige', xlumieres: 'Guirlande humaine' })[v])]) if (t) earn(p, t);
  const q = (raw.v ?? 1) < 2 ? recast(p) : p; const r = (raw.v ?? 1) < 3 ? refund(q, raw.trails) : q; return (raw.v ?? 1) < 4 ? { ...r, v: 4, chests: r.chests.map((c) => (c === 2 ? 4 : c)) } : r; // six coffres : le royal change de place
}
/** Prix d'achat des anciennes traînées. Chaque balle a maintenant la sienne : tout ce qui a été dépensé est rendu, et une traînée gagnée pendant un événement vaut 10 diamants. */
const OLD_TRAILS: Record<string, [coins: number, gems: number]> = { craie: [300, 0], herbe: [500, 0], ecume: [800, 0], bonbon: [1500, 0], etincelle: [0, 25], confettis: [0, 40], aurore: [0, 70], xflocons: [0, 10], xsucre: [0, 10], xguirlande: [0, 10] };
function refund(p: Profile, trails: string[] = []): Profile {
  const q = { ...p } as Profile & { trail?: string; trails?: string[] }; for (const id of new Set(trails)) { const [c, g] = OLD_TRAILS[id] ?? [0, 0]; q.coins += c; q.gems += g; } delete q.trail; delete q.trails; return q;
}
/** Avant la collection à cinq raretés : rang des 30 anciennes balles, cartes et pièces dépensées par niveau, valeur d'une carte en éclats. */
const OLD_RAR: Record<string, number> = Object.fromEntries(['atlas galet noisette cerise citron menthe sabot marine', 'sillage coquille trefle brique pollen brume reglisse', 'comete quartz flocon ambre mousse boussole', 'orage lagon braise givre rouage', 'eclipse aurore couronne titan'].flatMap((l, r) => l.split(' ').map((id) => [id, r])));
const OLD_CARDS = [[0, 4, 10, 24, 60], [0, 3, 8, 18, 44], [0, 3, 6, 13, 30], [0, 2, 5, 10, 20], [0, 2, 4, 7, 12]], OLD_COINS = [[0, 60, 160, 400, 900], [0, 100, 260, 620, 1400], [0, 180, 450, 1000, 2200], [0, 320, 800, 1700, 3600], [0, 600, 1500, 3000, 6000]], CARD = [1, 2, 5, 15, 40];
/** Passage à la nouvelle collection : chaque balle garde son niveau, les cartes deviennent des éclats, et une balle fondue dans une autre déjà possédée est remboursée. */
function recast(p: Profile): Profile {
  const balls: Profile['balls'] = {}; let shards = p.shards, coins = p.coins;
  for (const [id, o] of Object.entries(p.balls)) {
    const r = OLD_RAR[id], to = MOVED[id] ?? id; if (r === undefined) { balls[id] = { ...o }; continue; } shards += (o.cards ?? 0) * CARD[r];
    const had = balls[to]; if (!had) { balls[to] = { lvl: o.lvl }; continue; }
    for (let l = 1; l < Math.min(had.lvl, o.lvl); l++) { shards += OLD_CARDS[r][l] * CARD[r]; coins += OLD_COINS[r][l]; } shards += RARITIES[BALL.get(to)!.rar].dup; had.lvl = Math.max(had.lvl, o.lvl);
  }
  return { ...p, v: 2, balls, shards, coins, ball: MOVED[p.ball] ?? p.ball };
}

/**
 * Les six anciennes caractéristiques sont devenues Force et Précision. Chaque pièce dépensée compte :
 * elle est réinvestie dans l'une ou l'autre, et le reste est rendu.
 */
export function convert(st: Record<string, number>): { up: StatLevels; coins: number } {
  const spent = (l: string[]) => { let c = 0; for (const s of l) for (let n = 1; n < Math.min(20, st[s] ?? 1); n++) c += Math.round((60 + 34 * n + 7.5 * n * n) / 10) * 10; return c; };
  const up: StatLevels = { pow: 0, pre: 0 }; let rest = 0;
  for (const [s, l] of [['pow', ['pow', 'bou', 'res']], ['pre', ['pre', 'con', 'bra']]] as [Stat, string[]][]) { let c = spent(l); while (up[s] < MAX_STAT && c >= statCost(up[s])) c -= statCost(up[s]++); rest += c; }
  return { up, coins: rest };
}

// ------------------------------------------------------------ niveaux
export const MAX_LEVEL = 100;
export const xpNeed = (l: number) => 80 + 22 * l;
export function levelOf(xp: number) { let l = 1; while (l < MAX_LEVEL && xp >= xpNeed(l)) { xp -= xpNeed(l); l++; } return { lvl: l, into: xp, need: xpNeed(l) }; }
export { allTitles, titleRar, TITLES, CHEST_TITLES } from './titres.ts';
/** Titres : très rares, un peu moins dans les beaux coffres. Chance (%) d'en trouver un qui manque encore, puis chances relatives de chaque rareté : plus le coffre est précieux, plus le titre l'est. */
export const TITLE_DROP = [6, 9, 12, 16, 24, 38], TITLE_W = [[60, 28, 9, 2.5, 0.4, 0.1], [48, 32, 14, 5, 0.8, 0.2], [34, 34, 21, 9, 1.6, 0.4], [18, 30, 30, 16, 5, 1], [0, 22, 36, 28, 11, 3], [0, 0, 30, 38, 23, 9]];
function drawTitle(p: Profile, type: number, rnd: () => number): ChestLoot['title'] {
  if (rnd() * 100 >= TITLE_DROP[type]) return undefined; const pool = CHEST_TITLES.flatMap((l, r) => l.filter((t) => !p.titles.includes(t)).map((t) => [t, r, TITLE_W[type][r] / l.length] as const)).filter((x) => x[2] > 0); if (!pool.length) return undefined;
  let q = rnd() * pool.reduce((a, x) => a + x[2], 0), k = 0; while (k < pool.length - 1 && (q -= pool[k][2]) > 0) k++; earn(p, pool[k][0]); return { t: pool[k][0], rar: pool[k][1] };
}
export const AVATARS = ['balle', 'soleil', 'vague', 'feuille', 'montagne', 'flamme', 'flocon', 'couronne', 'engrenage', 'etoile', 'lune', 'cactus'];
const LEVEL_AVATAR: Record<number, string> = { 7: 'montagne', 14: 'cactus', 22: 'flamme', 30: 'flocon', 45: 'engrenage', 60: 'lune' };
export const avatarLevel = (a: string) => Object.keys(LEVEL_AVATAR).find((l) => LEVEL_AVATAR[Number(l)] === a) ?? '';
export interface Gains { xp: number; coins: number; gems: number; chests: number[]; levels: number[]; unlocks: string[]; ach: string[]; ev?: number; /** points de l'événement de la semaine */ sem?: number; /** nouveau rang de prestige */ pres?: number; /** balle gagnée en tournoi */ ball?: { id: string; rar: number; isNew: boolean; shards: number } }
export const noGains = (): Gains => ({ xp: 0, coins: 0, gems: 0, chests: [], levels: [], unlocks: [], ach: [] });
export function grant(p: Profile, g: Gains, o: { xp?: number; coins?: number; gems?: number; chest?: number }) {
  if (o.coins) { p.coins += o.coins; g.coins += o.coins; }
  if (o.gems) { p.gems += o.gems; g.gems += o.gems; }
  if (o.chest !== undefined) { p.chests.push(o.chest); g.chests.push(o.chest); }
  if (o.xp) {
    const a = levelOf(p.xp).lvl; p.xp += o.xp; g.xp += o.xp; const b = levelOf(p.xp).lvl;
    for (let l = a + 1; l <= b; l++) {
      g.levels.push(l); p.coins += 40 + 6 * l; g.coins += 40 + 6 * l;
      if (l % 5 === 0) { const c = l % 20 === 0 ? 4 : l % 10 === 0 ? 2 : 1; p.chests.push(c); g.chests.push(c); }
      if (l % 10 === 0) { p.gems += 10; g.gems += 10; }
      if (TITLES[l]) earn(p, TITLES[l]);
      if (LEVEL_AVATAR[l] && !p.avatars.includes(LEVEL_AVATAR[l])) { p.avatars.push(LEVEL_AVATAR[l]); g.unlocks.push('Nouvel avatar'); }
    }
  }
}

// ------------------------------------------------------------ coffres, améliorations, boutique
/**
 * Un coffre contient toujours des pièces et deux cartes d'atout, souvent une balle, rarement un titre.
 * `ball` : chance d'y trouver une balle ; `w` : chances (%) de sa rareté, de Commune à Ancestrale. Le coffre de cuivre sert de référence.
 */
export const CHESTS = [
  { name: 'Coffre en bois', coins: [40, 90], w: [62, 27, 8.6, 2, 0.35, 0.05], gems: [0.35, 1, 2], ball: 0.5 },
  { name: 'Coffre de cuivre', coins: [120, 220], w: [50, 30, 15, 4, 0.9, 0.1], gems: [0.7, 2, 4], ball: 0.65 },
  { name: 'Coffre d’émeraude', coins: [180, 300], w: [38, 36, 19, 5.5, 1.3, 0.2], gems: [0.85, 3, 5], ball: 0.8 },
  { name: 'Coffre d’améthyste', coins: [240, 400], w: [22, 42, 25.5, 8.2, 2, 0.3], gems: [1, 3, 7], ball: 0.9 },
  { name: 'Coffre royal', coins: [350, 600], w: [0, 51, 33.5, 12, 3, 0.5], gems: [1, 5, 10], ball: 1 },
  { name: 'Coffre d’obsidienne', coins: [600, 1000], w: [0, 32, 42, 19, 6, 1], gems: [1, 10, 18], ball: 1 },
];
/** Cartes d'atout par coffre. */
export const CARDS = 2;
/** Jamais plus de deux coffres d'affilée sans balle. */
export const NO_BALL = 2;
/** 3v3 classé : nombre de victoires pour un butin d'équipe (un coffre de cuivre). */
export const CREW = 3;
/** Garantie progressive : au plus tard au 12e coffre sans balle épique ou mieux, puis au 60e sans légendaire ou mieux. */
export const PITY = [20, 80] as const;
/** Coffre d'une victoire, tiré au sort par le serveur : chances (%) de chaque catégorie. */
export const CHEST_DROP = [44, 29, 15, 7.5, 3.5, 1];
export const dropChest = (rnd: () => number) => { let q = rnd() * 100, i = 0; while (i < CHEST_DROP.length - 1 && (q -= CHEST_DROP[i]) > 0) i++; return i; };
export interface ChestLoot { type: number; coins: number; gems: number; /** balle trouvée, vide s'il n'y en a pas */ ball: string; rar: number; isNew: boolean; /** éclats reçus pour un doublon */ shards: number; /** obtenue grâce à la garantie */ sure?: boolean; /** coffres restants avant la prochaine épique garantie */ left: number; /** cartes d'atout, de la moins à la plus rare ; éclats pour celles qui dépassent la réserve maximale */ cards: { id: PowerId; isNew: boolean; n: number; have: number; shards: number }[]; /** titre trouvé en plus */ title?: { t: string; rar: number } }
/** Chances (%) de rareté d'une carte d'atout, de Commune à Ancestrale, pour chaque coffre. Affichées telles quelles aux joueurs. */
export const CARD_W = [[70, 25, 4.5, 0.45, 0.04, 0.01], [58, 33, 8, 0.9, 0.08, 0.02], [46, 38, 14, 1.8, 0.15, 0.05], [32, 42, 22, 3.6, 0.3, 0.1], [18, 42, 32, 7, 0.7, 0.3], [6, 36, 44, 12, 1.4, 0.6]];
/** Tire la rareté, puis une carte de cette rareté ; celle qu'on n'a jamais trouvée sort deux fois plus souvent que ses semblables. La première trouvée est toujours nouvelle. */
function drawCard(p: Profile, type: number, not: PowerId | undefined, rnd: () => number): ChestLoot['cards'][number] {
  const w = CARD_W[type] ?? CARD_W[0]; let q = rnd() * 100, r = 0; while (r < w.length - 1 && (q -= w[r]) >= 0) r++;
  // Les débutants découvrent d'abord les pouvoirs simples. La rareté tirée, elle, ne change jamais.
  const lv = levelOf(p.xp).lvl, soon = (id: PowerId) => p.cards.includes(id) || POWERS[id].lvl <= lv + 5, can = (id: PowerId) => id !== not && POWERS[id].rar === r && (p.cards.length > 2 || !p.cards.includes(id));
  let pool: PowerId[] = []; for (; !pool.length; r--) pool = (POWER_IDS.some((id) => can(id) && soon(id)) ? POWER_IDS.filter((id) => can(id) && soon(id)) : POWER_IDS.filter(can)).flatMap((id) => (p.cards.includes(id) ? [id] : [id, id])); r++; // deux fois la même carte unique : la seconde descend d'un rang
  const id = pool[Math.floor(rnd() * pool.length)], had = p.stock[id] ?? 0, isNew = !p.cards.includes(id), n = Math.max(0, Math.min(CARD_PACK[r], CARD_CAP[r] - had)), shards = Math.round((RARITIES[r].dup * (CARD_PACK[r] - n)) / CARD_PACK[r]);
  if (isNew) p.cards.push(id); p.stock[id] = had + n; p.shards += shards; return { id, isNew, n, have: had + n, shards };
}
/** Toutes les balles classiques sortent des coffres ; seules l'Atlas du départ et les cadeaux personnels n'y sont pas. */
export const DROPS = SET.filter((b) => b.id !== 'atlas');
/** Poids d'une balle parmi celles de sa rareté : la moins chère sort plus souvent que la plus chère, et une balle qui manque à la collection trois fois plus. */
const heft = (p: Profile, b: Ball) => Math.sqrt(RAR_BASE[b.rar] / PRICE[b.id]) * (p.balls[b.id] ? 1 : 3);
const RAR_BASE = [0, 1, 2, 3, 4, 5].map((r) => Math.min(...DROPS.filter((b) => b.rar === r).map((b) => PRICE[b.id])));
/** Chance (0 à 1) qu'un coffre de ce type donne cette balle à ce joueur, hors garanties. */
export function ballOdds(p: Profile, id: string, type: number): number {
  const b = DROPS.find((x) => x.id === id), c = CHESTS[type]; if (!b || !c) return 0; const l = DROPS.filter((x) => x.rar === b.rar); return (c.ball * c.w[b.rar] * heft(p, b)) / l.reduce((a, x) => a + heft(p, x), 0) / 100;
}
/** Donne une balle de cette rareté ; en double, elle se change en éclats. */
function takeBall(p: Profile, rar: number, rnd: () => number) {
  const pool = DROPS.filter((b) => b.rar === rar); let q = rnd() * pool.reduce((a, x) => a + heft(p, x), 0), k = 0; while (k < pool.length - 1 && (q -= heft(p, pool[k])) >= 0) k++; const b = pool[k], isNew = !p.balls[b.id], shards = isNew ? 0 : RARITIES[rar].dup;
  if (isNew) p.balls[b.id] = { lvl: 1 }; p.shards += shards; return { id: b.id, rar, isNew, shards };
}
/** Une balle précise, offerte : si le joueur l'a déjà, elle devient des éclats comme un doublon de coffre. */
export function giveBall(p: Profile, id: string) {
  const b = BALL.get(id); if (!b) return null; const isNew = !p.balls[id], shards = isNew ? 0 : RARITIES[b.rar].dup;
  if (isNew) p.balls[id] = { lvl: 1 }; p.shards += shards; return { id, rar: b.rar, isNew, shards };
}
/** Victoire finale d'un tournoi, en plus des points gagnés à chaque match. `w` : chances (%) de rareté de la balle, de Commune à Ancestrale. */
export const TOUR_PRIZE = [
  { chest: 3, coins: 300, gems: 6, w: [0, 58, 31, 9, 1.8, 0.2] },
  { chest: 4, coins: 400, gems: 9, w: [0, 51, 33.5, 12, 3, 0.5] },
  { chest: 4, coins: 550, gems: 13, w: [0, 42, 38, 15.2, 4, 0.8] },
  { chest: 5, coins: 800, gems: 20, w: [0, 32, 42, 19, 6, 1] },
];
/** Prestige d'un tournoi, de 0 à 3 : il monte avec le nombre d'engagés et leur niveau moyen. */
export const tourTier = (size: number, avg: number) => (size >= 16 ? 1 : 0) + (avg >= 1600 ? 1 : 0) + (avg >= 1850 ? 1 : 0);
export function prizeBall(p: Profile, w: number[], rnd: () => number) { let q = rnd() * 100, rar = 0; while (rar < w.length - 1 && (q -= w[rar]) >= 0) rar++; return takeBall(p, rar, rnd); }
export function openChest(p: Profile, i: number, rnd: () => number): ChestLoot | null {
  const type = p.chests[i], c = CHESTS[type]; if (!c) return null; p.chests.splice(i, 1); p.odd.open = (p.odd.open ?? 0) + 1;
  const r = (a: number, b: number) => Math.floor(a + rnd() * (b - a + 1)), coins = r(c.coins[0], c.coins[1]), gems = rnd() < c.gems[0] ? r(c.gems[1], c.gems[2]) : 0;
  const a = drawCard(p, type, undefined, rnd), cards = [a, drawCard(p, type, a.id, rnd)].sort((x, y) => POWERS[x.id].rar - POWERS[y.id].rar), title = drawTitle(p, type, rnd); p.coins += coins; p.gems += gems;
  const floor = p.pity[1] + 1 >= PITY[1] ? LEGEND : p.pity[0] + 1 >= PITY[0] ? EPIC : 0;
  if (!floor && p.nob < NO_BALL && rnd() >= c.ball) { p.nob++; p.odd.poor = (p.odd.poor ?? 0) + 1; p.pity = [p.pity[0] + 1, p.pity[1] + 1]; return { type, coins, gems, ball: '', rar: 0, isNew: false, shards: 0, left: PITY[0] - p.pity[0], cards, ...(title ? { title } : {}) }; }
  let q = rnd() * 100, rar = 0; while (rar < c.w.length - 1 && (q -= c.w[rar]) > 0) rar++;
  const sure = rar < floor; p.nob = 0; rar = Math.max(rar, floor);
  const { id, isNew, shards } = takeBall(p, rar, rnd); p.pity = [rar >= EPIC ? 0 : p.pity[0] + 1, rar >= LEGEND ? 0 : p.pity[1] + 1];
  return { type, coins, gems, ball: id, rar, isNew, shards, ...(sure ? { sure } : {}), left: PITY[0] - p.pity[0], cards, ...(title ? { title } : {}) };
}
export function upgradeStat(p: Profile, s: Stat): string | null {
  if (!STATS.includes(s)) return 'Caractéristique inconnue.';
  if (p.up[s] >= MAX_STAT) return 'Niveau maximal atteint.';
  const c = statCost(p.up[s]); if (p.coins < c) return 'Il te manque ' + (c - p.coins) + ' pièces.';
  p.coins -= c; p.up[s]++; return null;
}
export function upgradeBall(p: Profile, id: string): string | null {
  const o = p.balls[id], d = BALL.get(id); if (!o || !d || d.skin) return 'Balle non débloquée.';
  if (o.lvl >= BALL_MAX) return 'Niveau maximal atteint.';
  const n = RARITIES[d.rar].up[o.lvl], coins = RARITIES[d.rar].coins[o.lvl];
  if (p.shards < n) return 'Il te manque ' + (n - p.shards) + ' éclats.'; if (p.coins < coins) return 'Il te manque ' + (coins - p.coins) + ' pièces.';
  p.shards -= n; p.coins -= coins; o.lvl++; return null;
}
export const VICTORIES: Record<string, { name: string; kind: 'confetti' | 'snow' | 'lights' | 'gifts'; colors: string[] }> = { confettis: { name: 'Confettis', kind: 'confetti', colors: ['#e8473a', '#f6d23b', '#3fa9dc', '#5cb257', '#ffffff'] } };
export const AVATAR_PRICE: Record<string, number> = { etoile: 30, couronne: 80 };
export function buy(p: Profile, kind: string, id: string): string | null {
  // Une carte achetée est une utilisation de plus dans la réserve, rien d'autre.
  if (kind === 'card') { if (!Object.hasOwn(POWERS, id)) return 'Article inconnu.'; const k = id as PowerId, q = POWERS[k], n = p.stock[k] ?? 0; if (n >= CARD_CAP[q.rar]) return 'Ta réserve est pleine pour cette carte.'; if (p.coins < q.price) return 'Il te manque ' + (q.price - p.coins) + ' pièces.'; p.coins -= q.price; p.stock[k] = n + 1; if (!p.cards.includes(k)) p.cards.push(k); return null; }
  if (kind === 'ball') { const b = SET.find((x) => x.id === id), c = b && PRICE[b.id]; if (!c) return 'Article inconnu.'; if (p.balls[id]) return 'Déjà possédée.'; if (p.gems < c) return 'Il te manque ' + (c - p.gems) + ' diamants.'; p.gems -= c; p.balls[id] = { lvl: 1 }; return null; }
  const c = AVATAR_PRICE[id]; if (kind !== 'avatar' || !c) return 'Article inconnu.'; if (p.avatars.includes(id)) return 'Déjà possédé.';
  if (p.gems < c) return 'Pas assez de diamants.'; p.gems -= c; p.avatars.push(id); p.avatar = id; return null;
}

// ------------------------------------------------------------ missions, succès, connexion quotidienne
export const dayOf = (ms: number) => Math.floor((ms + 3600e3) / 864e5); // journée à l'heure d'hiver de Paris
export const weekOf = (ms: number) => Math.floor((dayOf(ms) + 3) / 7);
type Key = 'play' | 'win' | 'fin' | 'bounce' | 'friend' | 'power' | 'under' | 'daily' | 'tour' | 'trio' | 'trioWin' | 'bank' | 'soft' | 'above' | 'pure' | 'ace' | 'squad' | 'long' | 'splash' | 'comeback';
interface MissionDef { name: string; key: Key; goal: number; coins: number; xp: number; chest?: number; gems?: number }
export const MISSIONS: Record<string, MissionDef> = {
  play3: { name: 'Joue 3 matchs', key: 'play', goal: 3, coins: 60, xp: 30 }, win2: { name: 'Gagne 2 matchs', key: 'win', goal: 2, coins: 90, xp: 40 }, fin6: { name: 'Rentre 3 balles', key: 'fin', goal: 3, coins: 60, xp: 30 },
  bounce30: { name: 'Fais 30 rebonds', key: 'bounce', goal: 30, coins: 60, xp: 30 }, friend1: { name: 'Joue un match avec un ami', key: 'friend', goal: 1, coins: 100, xp: 50 }, power4: { name: 'Utilise 4 pouvoirs', key: 'power', goal: 4, coins: 60, xp: 30 },
  under2: { name: 'Rentre 2 balles en 2 tirs ou moins', key: 'under', goal: 2, coins: 100, xp: 50 }, daily1: { name: 'Tente le défi quotidien', key: 'daily', goal: 1, coins: 60, xp: 30 },
  bank1: { name: 'Rentre une balle après 2 rebonds', key: 'bank', goal: 1, coins: 110, xp: 50 }, soft1: { name: 'Rentre une balle avec moins de 20 % de puissance', key: 'soft', goal: 1, coins: 90, xp: 40 }, above1: { name: 'Bats un adversaire mieux classé', key: 'above', goal: 1, coins: 110, xp: 50 },
  pure1: { name: 'Gagne sans utiliser d’atout', key: 'pure', goal: 1, coins: 90, xp: 40 }, ace1: { name: 'Réussis un trou en un', key: 'ace', goal: 1, coins: 130, xp: 60 }, squad1: { name: 'Gagne en équipe avec un ami', key: 'squad', goal: 1, coins: 140, xp: 60 },
  long1: { name: 'Rentre une balle de très loin', key: 'long', goal: 1, coins: 120, xp: 50 }, splash1: { name: 'Envoie un adversaire à l’eau', key: 'splash', goal: 1, coins: 130, xp: 60 }, come1: { name: 'Gagne après avoir été mené', key: 'comeback', goal: 1, coins: 140, xp: 60 },
  trio1: { name: 'Joue un 3v3', key: 'trio', goal: 1, coins: 80, xp: 40 },
  wTrio: { name: 'Gagne 5 rencontres en 3v3', key: 'trioWin', goal: 5, coins: 350, xp: 200, gems: 8, chest: 3 },
  wPlay: { name: 'Joue 20 matchs', key: 'play', goal: 20, coins: 300, xp: 150, chest: 1 }, wWin: { name: 'Gagne 10 matchs', key: 'win', goal: 10, coins: 400, xp: 200, chest: 1 }, wFriend: { name: 'Joue 6 matchs avec un ami', key: 'friend', goal: 6, coins: 300, xp: 200, gems: 5 }, wTour: { name: 'Termine un tournoi', key: 'tour', goal: 1, coins: 250, xp: 150, gems: 5 },
};
/** Chaque jour : un objectif simple, un tir à tenter, un défi de partie. Les trois listes tournent à des rythmes différents, donc la combinaison se répète rarement. */
export const DAILY = [['play3', 'fin6', 'bounce30', 'daily1', 'win2', 'trio1', 'power4'], ['bank1', 'soft1', 'long1', 'ace1', 'under2'], ['above1', 'pure1', 'squad1', 'splash1', 'come1', 'friend1']];
export function refreshMissions(p: Profile, now: number): boolean {
  const d = dayOf(now), w = weekOf(now); let ch = false;
  if (p.missions.day !== d) { p.missions.day = d; p.missions.d = DAILY.map((l) => ({ id: l[d % l.length], n: 0, got: false })); ch = true; }
  if (p.missions.week !== w) { p.missions.week = w; p.missions.w = ['wPlay', 'wWin', 'wTrio', 'wFriend', 'wTour'].map((id) => ({ id, n: 0, got: false })); ch = true; }
  return ch;
}
export function track(p: Profile, now: number, k: Partial<Record<Key, number>>) {
  refreshMissions(p, now);
  for (const m of [...p.missions.d, ...p.missions.w]) { const d = MISSIONS[m.id]; if (d) m.n = Math.min(d.goal, m.n + (k[d.key] ?? 0)); }
}
export function claimMission(p: Profile, id: string, now: number, g = noGains()): Gains | null {
  refreshMissions(p, now);
  const m = [...p.missions.d, ...p.missions.w].find((q) => q.id === id), d = MISSIONS[id];
  if (!m || !d || m.got || m.n < d.goal) return null;
  m.got = true; grant(p, g, { coins: d.coins, xp: d.xp, gems: d.gems, chest: d.chest }); return g;
}
/** Toutes les récompenses prêtes, du jour et de la semaine, en une seule fois. */
export function claimMissions(p: Profile, now: number): Gains | null {
  refreshMissions(p, now); const ids = [...p.missions.d, ...p.missions.w].filter((m) => !m.got && MISSIONS[m.id] && m.n >= MISSIONS[m.id].goal).map((m) => m.id), g = noGains();
  for (const id of ids) claimMission(p, id, now, g); return ids.length ? g : null;
}
export function claimLogin(p: Profile, now: number): Gains | null {
  const d = dayOf(now); if (p.login.day === d) return null;
  p.login.streak = p.login.day === d - 1 ? p.login.streak + 1 : 1; p.login.day = d;
  const k = (p.login.streak - 1) % 7, g = noGains(); grant(p, g, { coins: 50 + 20 * k, gems: k === 6 ? 5 : 0, chest: k === 6 ? 2 : k === 2 || k === 4 ? 0 : undefined }); return g;
}
export const ownedBalls = (p: Profile) => SET.filter((b) => p.balls[b.id]).length;
/** `n` : avancée affichée tant que le succès n'est pas réussi. */
export interface Achievement { name: string; desc: string; ok: (p: Profile) => boolean; coins: number; gems?: number; n?: (p: Profile) => [number, number] }
/** Succès d'une collection de balles : réussi quand elles sont toutes possédées. */
export const setAch = (name: string, desc: string, ids: string[], coins: number, gems = 0): Achievement => { const have = (p: Profile) => ids.filter((id) => p.balls[id]).length; return { name, desc, ok: (p) => ids.length > 0 && have(p) === ids.length, coins, gems, n: (p) => [have(p), ids.length] }; };
const rare = (r: number) => SET.filter((b) => b.rar === r).map((b) => b.id), of = (e: string) => Object.keys(ELEMENT).filter((id) => ELEMENT[id] === e);
export const ACH: Record<string, Achievement> = {
  first: { name: 'Première balle', desc: 'Termine un match', ok: (p) => p.tot.games >= 1, coins: 50 }, win1: { name: 'Goût de la victoire', desc: 'Gagne un match', ok: (p) => p.tot.wins >= 1, coins: 80 },
  hio: { name: 'Trou en un', desc: 'Rentre la balle en un seul tir', ok: (p) => p.tot.hio >= 1, coins: 150 }, hio25: { name: 'Sniper', desc: '25 trous en un', ok: (p) => p.tot.hio >= 25, coins: 600 },
  duo10: { name: 'Inséparables', desc: '10 matchs en duo avec un ami', ok: (p) => p.tot.duo >= 10, coins: 200 }, duo100: { name: 'Vieux complices', desc: '100 matchs en duo avec un ami', ok: (p) => p.tot.duo >= 100, coins: 1000 },
  streak5: { name: 'En feu', desc: '5 victoires d’affilée', ok: (p) => p.tot.best >= 5, coins: 250 }, streak10: { name: 'Intouchable', desc: '10 victoires d’affilée', ok: (p) => p.tot.best >= 10, coins: 700 },
  win50: { name: 'Compétiteur', desc: '50 victoires', ok: (p) => p.tot.wins >= 50, coins: 500 }, win250: { name: 'Machine à gagner', desc: '250 victoires', ok: (p) => p.tot.wins >= 250, coins: 1500 },
  bounce500: { name: 'Billard', desc: '500 rebonds', ok: (p) => p.tot.bounces >= 500, coins: 250 }, water20: { name: 'Pieds mouillés', desc: '20 balles à l’eau', ok: (p) => p.tot.water >= 20, coins: 100 },
  tour1: { name: 'Champion du jour', desc: 'Remporte un tournoi', ok: (p) => p.tot.tourWins >= 1, coins: 400 }, tour10: { name: 'Vitrine pleine', desc: 'Remporte 10 tournois', ok: (p) => p.tot.tourWins >= 10, coins: 1500 },
  tour_plus: { name: 'Explorateur', desc: 'Termine 25 parcours différents', ok: (p) => COURSES.filter((c) => p.best[c.id]).length >= 25, coins: 600 },
  tour_all: { name: 'Grand tour', desc: 'Termine les 10 parcours classiques', ok: (p) => CLASSICS.every((c) => p.best[c.id]), coins: 400 }, balls10: { name: 'Collectionneur', desc: 'Possède 10 balles', ok: (p) => ownedBalls(p) >= 10, coins: 300 },
  balls3: { name: 'Premières trouvailles', desc: 'Possède 3 balles', ok: (p) => ownedBalls(p) >= 3, coins: 100 },
  set0: setAch('Les classiques', 'Réunis toutes les balles communes', rare(0), 300, 5), set1: setAch('Belle vitrine', 'Réunis toutes les balles rares', rare(1), 600, 10), set2: setAch('Collection épique', 'Réunis toutes les balles épiques', rare(2), 1200, 20),
  set3: setAch('Salle des légendes', 'Réunis toutes les balles légendaires', rare(3), 2500, 40), set4: setAch('Mythologie', 'Réunis toutes les balles mythiques', rare(4), 5000, 80),
  nuit: setAch('Maîtrise des ténèbres', 'Réunis les ancestrales des ténèbres', of('nuit'), 3000, 50), glace: setAch('Maîtrise de la glace', 'Réunis les ancestrales de glace', of('glace'), 3000, 50), feu: setAch('Maîtrise du feu', 'Réunis les ancestrales de feu', of('feu'), 3000, 50), mondes: setAch('Bâtisseur de mondes', 'Réunis les six ancestrales des mondes', ['arbre', 'leviathan', 'sphinx', 'forge', 'architecte', 'roi'], 6000, 100),
  ateliers: setAch('Maître des ateliers', 'Réunis les six ancestrales de l’atelier', ['jardin', 'epure', 'ombres', 'rosace', 'singularite', 'mondes'], 6000, 100),
  foot: setAch('Ballon rond', 'Réunis toutes les balles de football', THEMES.foot.ids, 800, 15), pays: setAch('Tour du monde', 'Réunis toutes les balles des pays', THEMES.pays.ids, 2000, 35), cultures: setAch('Trésors du monde', 'Réunis toutes les balles des cultures', THEMES.cultures.ids, 6000, 90), humour: setAch('Rien de sérieux', 'Réunis toutes les balles d’humour', THEMES.humour.ids, 1500, 25), objets: setAch('Cabinet de curiosités', 'Réunis toutes les balles d’objets', THEMES.objets.ids, 6000, 90),
  balls30: { name: 'Collection complète', desc: 'Possède toutes les balles', ok: (p) => ownedBalls(p) >= SET.length, coins: 3000 }, stat20: { name: 'Spécialiste', desc: 'Entraîne la Force ou la Précision au maximum', ok: (p) => STATS.some((s) => p.up[s] >= MAX_STAT), coins: 1000 },
};
export function checkAch(p: Profile, g: Gains, now: number) { for (const [id, a] of Object.entries(ACH)) if (!p.ach[id] && a.ok(p)) { p.ach[id] = now; g.ach.push(a.name); grant(p, g, { coins: a.coins, gems: a.gems, xp: 25 }); } }

// ------------------------------------------------------------ prestige
/** Exploits de compétition. Avec le record de points, ils ouvrent les rangs de prestige. */
export const FEATS: [name: string, ok: (t: Profile['tot']) => boolean][] = [['10 victoires', (t) => t.wins >= 10], ['5 victoires d’affilée', (t) => t.best >= 5], ['5 trous en un', (t) => t.hio >= 5], ['50 victoires', (t) => t.wins >= 50], ['Un tournoi gagné', (t) => t.tourWins >= 1], ['10 victoires d’affilée', (t) => t.best >= 10], ['25 trous en un', (t) => t.hio >= 25], ['250 victoires', (t) => t.wins >= 250], ['10 tournois gagnés', (t) => t.tourWins >= 10],
  ['15 victoires d’affilée', (t) => t.best >= 15], ['500 victoires', (t) => t.wins >= 500], ['50 trous en un', (t) => t.hio >= 50], ['25 tournois gagnés', (t) => t.tourWins >= 25], ['1 000 victoires', (t) => t.wins >= 1000], ['100 trous en un', (t) => t.hio >= 100], ['20 victoires d’affilée', (t) => t.best >= 20],
  ['1 500 victoires', (t) => t.wins >= 1500], ['200 trous en un', (t) => t.hio >= 200], ['50 tournois gagnés', (t) => t.tourWins >= 50], ['25 victoires d’affilée', (t) => t.best >= 25], ['2 500 victoires', (t) => t.wins >= 2500], ['300 trous en un', (t) => t.hio >= 300], ['100 tournois gagnés', (t) => t.tourWins >= 100]];
/** Ce qu'il faut pour chaque rang : un record de points et un nombre d'exploits. */
export const PRESTIGE = [{ elo: 1200, feats: 1 }, { elo: 1400, feats: 2 }, { elo: 1600, feats: 3 }, { elo: 1800, feats: 4 }, { elo: 2000, feats: 5 }, { elo: 2300, feats: 6 },
  { elo: 2700, feats: 7 }, { elo: 3200, feats: 8 }, { elo: 4000, feats: 9 }, { elo: 5000, feats: 10 }, { elo: 6500, feats: 11 }, { elo: 8000, feats: 12 }, { elo: 10000, feats: 13 },
  { elo: 12000, feats: 14 }, { elo: 13500, feats: 15 }, { elo: 15000, feats: 16 }, { elo: 16000, feats: 17 }, { elo: 17500, feats: 18 }, { elo: 19000, feats: 19 }, { elo: 20000, feats: 20 }];
export const featsOf = (p: Profile) => FEATS.filter(([, ok]) => ok(p.tot)).length;
/** Met à jour le rang à partir du meilleur record : il monte, il ne redescend jamais. Rend le nouveau rang s'il vient de monter. */
export function checkPrestige(p: Profile, peak: number): number { const f = featsOf(p); let n = 0; while (n < PRESTIGE.length && peak >= PRESTIGE[n].elo && f >= PRESTIGE[n].feats) n++; if (n <= (p.pres ?? 0)) return 0; p.pres = n; return n; }

// ------------------------------------------------------------ classement
/** Un seul classement pour tous les modes de compétition (1v1, 2v2, 3v3, tournois). Les anciens classements séparés restent en base, sans être lus (voir db.ts). */
export const LADDER = 'global';
/** `peak` est le record de toujours : il ne redescend jamais, même d'une saison à l'autre. */
export interface LadderRow { rating: number; peak: number; w: number; l: number; streak: number; best: number }
export const START_ELO = 1000, MIN_ELO = 100;
export const freshRow = (): LadderRow => ({ rating: START_ELO, peak: START_ELO, w: 0, l: 0, streak: 0, best: 0 });
/** Seuils auxquels l'emblème change d'apparence. Au-delà du dernier, les points continuent de monter. */
export const TIERS = [0, 1000, 1200, 1400, 1600, 1800, 2000, 2300, 2700, 3200, 4000, 5000, 6500, 8000, 10000, 12000, 13500, 15000, 16000, 17500, 19000, 20000];
export function tierOf(rating: number) { let i = TIERS.length - 1; while (i > 0 && rating < TIERS[i]) i--; return i; }
/** Palier actuel, points restants avant le suivant et avancée (0 à 1). */
export function rankOf(rating: number) { const i = tierOf(rating), lo = TIERS[i], hi = TIERS[i + 1]; return hi === undefined ? { i, next: 0, at: 0, pct: 1 } : { i, next: hi - rating, at: hi, pct: (rating - lo) / (hi - lo) }; }
/** Chances de gagner selon l'écart de classement : 50 % à égalité, 76 % avec 200 points d'avance. */
export const expected = (mine: number, theirs: number) => 1 / (1 + Math.pow(10, (force(theirs) - force(mine)) / 400));
/** Au-delà de 3 000 points, le niveau du meilleur adversaire virtuel, les points ne comptent plus comme de la force : on y affronte des égaux, et chaque victoire fait encore monter. Les rangs jusqu'à 10 000 restent donc accessibles. */
export const FORCE_MAX = 3000, force = (r: number) => Math.min(r, FORCE_MAX);
/** Enjeu d'une rencontre à égalité : le double de ce qu'on y gagne ou perd (30, 60 et 80 points). `pow` : vitesse à laquelle l'écart de niveau change cet enjeu. */
export const STAKE: Record<string, { k: number; pow: number }> = { duel: { k: 60, pow: 3 }, duo: { k: 120, pow: 1 }, trio: { k: 160, pow: 1 } };
/**
 * Points qui passent du perdant au gagnant, quand le gagnant avait `p` chances de l'emporter. C'est un Elo, `K × (1 − p)`, dont K dépend de l'écart de niveau :
 * il rejoint 100 dans tous les modes quand un camp est nettement favori, puis 120 pour un véritable exploit.
 * K est le même vu des deux camps : en moyenne, chacun gagne autant qu'il perd, donc le classement ne monte pas tout seul avec le temps.
 */
export function stake(mode: string, p: number): number { const { k, pow } = STAKE[mode] ?? STAKE.duel, gap = Math.abs(2 * p - 1); return (k + (100 - k) * gap ** pow + 20 * gap ** 12) * (1 - p); }
/** Variation pour un camp de force `mine` contre `theirs`. `damp` la réduit entre joueurs qui se retrouvent sans cesse. */
export function eloDelta(mode: string, mine: number, theirs: number, won: boolean, damp = 1): number { const d = Math.round(stake(mode, won ? expected(mine, theirs) : expected(theirs, mine)) * damp); return won ? d : -d; }
/** Part des points encore en jeu entre deux vrais joueurs qui se sont déjà affrontés `again` fois en 24 heures. Entre amis, elle baisse dès la première revanche. */
export const damping = (again: number, friends: boolean) => Math.max(0.05, 0.6 ** Math.max(0, again - (friends ? 0 : 2)));
/**
 * Écart de niveau d'un adversaire en 1v1 : 60 % de rencontres équilibrées, 20 % contre nettement plus fort, 20 % contre nettement plus faible.
 * Une fois sur cinq, l'écart est énorme.
 */
export function spreadElo(rnd: () => number): number { const u = rnd(), v = rnd(); if (u < 0.6) return Math.round((2 * v - 1) * 100); const d = rnd() < 0.2 ? 500 + 700 * v : 150 + 350 * v; return Math.round(u < 0.8 ? d : -d); }
/** Force d'une équipe : la moyenne de ses joueurs. Mesuré avec le moteur du jeu : 1 000 + 2 000 fait à peu près jeu égal avec 1 500 + 1 500 (docs/BOTS.md). */
export const teamElo = (l: number[]) => l.reduce((a, r) => a + force(r), 0) / l.length;
/**
 * Entre amis de la même équipe, les points ne se partagent pas à parts égales : le mieux classé gagne moins et perd plus que celui d'en dessous, jusqu'à 40 % d'écart avec la part moyenne.
 * `l` : classements des vrais joueurs de l'équipe. Renvoie la part de chacun dans une victoire (1 : part moyenne) ; dans une défaite, c'est 2 moins cette part. Le total de l'équipe ne change pas.
 */
export function teamShares(l: number[]): number[] {
  if (l.length < 2) return l.map(() => 1); const s = l.map((r, i) => 0.4 * Math.tanh(((r - l.reduce((a, x, j) => (j === i ? a : a + x), 0) / (l.length - 1)) * Math.LN10) / 800)), m = s.reduce((a, x) => a + x, 0) / l.length; return s.map((x) => 1 - x + m);
}
/** Victoire exceptionnelle : l'équipe battue avait au moins six chances sur sept de gagner. */
export const upset = (mine: number, theirs: number) => expected(mine, theirs) <= 1 / 7;
export const FOE_MIN = 800, FOE_MAX = FORCE_MAX;
/**
 * Classements d'une équipe adverse virtuelle : imprévisible. Chaque joueur a son propre niveau, et un champion s'invite parfois, à 500 points de plus ou bien davantage.
 * Il vient d'autant plus souvent que le classement `lv` est haut, et plus souvent en 3v3 ; ses partenaires sont alors plutôt plus faibles que d'habitude.
 */
export function teamDraw(lv: number, n: number, rnd: () => number): number[] {
  const trio = n > 2, climb = Math.max(0, Math.min(1, (lv - 900) / 1500)), p = (trio ? 0.24 : 0.2) + (trio ? 0.35 : 0.3) * climb, star = rnd() < p, twin = star && trio && rnd() < 0.1 + 0.25 * climb;
  const team = (rnd() + rnd() - 1) * (trio ? 480 : 430) - 45, own = trio ? 640 : 560, l = Array.from({ length: n }, () => lv + team + (rnd() + rnd() - 1) * own - (star ? rnd() * 320 : 0));
  if (star) for (let k = 0; k < (twin ? 2 : 1); k++) l[k] = lv + 450 + (FOE_MAX - 450 - Math.min(lv, 2400)) * rnd() ** (2.4 - 1.2 * climb);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l.map((r) => Math.round(Math.max(FOE_MIN, Math.min(FOE_MAX, r))));
}
/** Un équipier virtuel, tout aussi imprévisible : souvent à quelques centaines de points, parfois un champion, parfois un débutant. */
export const mateDraw = (lv: number, rnd: () => number) => { const u = rnd(), v = rnd(); return Math.round(Math.max(FOE_MIN, Math.min(FOE_MAX, u < 0.18 ? lv + 400 + (FOE_MAX - 400 - Math.min(lv, 2500)) * v * v : u < 0.36 ? lv - 300 - 900 * v * v : lv + (v + rnd() - 1) * 420))); };
/** Plus de points gagnés que cela en une partie : jamais, bonus de série compris. */
export const MAX_GAIN = 120;
const STREAKS = [[20, 80], [15, 70], [10, 60], [5, 50], [4, 40], [3, 30], [2, 20]];
/** Bonus d'une série de `n` victoires classées de suite, la dernière comprise. Une seule série pour tous les modes. */
export const streakBonus = (n: number) => STREAKS.find(([k]) => n >= k)?.[1] ?? 0;
/** Bonus réellement versé, une fois ajouté aux `d` points de la victoire. `damp` le réduit comme eux entre joueurs qui se retrouvent sans cesse. */
/**
 * Chacun pour soi : ce que gagnent et perdent les quatre joueurs, du premier au dernier. Le troisième perd 20 points et le dernier 40 entre joueurs de même niveau, plus s'ils étaient
 * favoris, moins si les autres étaient bien plus forts. Le premier prend les deux tiers de cette mise, le deuxième le reste : rien n'est créé, tout est pris aux deux derniers.
 */
export function ffaDeltas(l: number[], damp = 1): number[] {
  const lose = (i: number, k: number) => { const o = l.filter((_, j) => j !== i); return Math.max(1, Math.round(k * Math.max(0.5, Math.min(1.5, 2 * expected(l[i], teamElo(o)))) * damp)); };
  const c = lose(2, 20), d = Math.max(c + 1, lose(3, 40)), pot = c + d, b = Math.min(Math.round(pot / 3), Math.ceil(pot / 2) - 1); return [pot - b, b, -c, -d];
}
/** Coffre du Chacun pour soi : 30 % de chances pour les deux premiers. Émeraude, améthyste ou royal pour le premier ; bois ou cuivre pour le deuxième. */
export const FFA_CHEST = 0.3;
export function ffaChest(place: number, rnd: () => number): number | undefined { if (place > 1 || rnd() >= FFA_CHEST) return undefined; const u = rnd(); return place ? (u < 0.6 ? 0 : 1) : u < 0.65 ? 2 : u < 0.95 ? 3 : 4; }
export const bonusFor = (n: number, d: number, damp = 1) => Math.max(0, Math.min(Math.round(streakBonus(n) * damp), MAX_GAIN - d));
export function applyRow(r: LadderRow, d: number, won: boolean) { r.rating = Math.max(MIN_ELO, r.rating + d); r.peak = Math.max(r.peak, r.rating); if (won) { r.w++; r.streak = Math.max(1, r.streak + 1); r.best = Math.max(r.best, r.streak); } else { r.l++; r.streak = Math.min(-1, r.streak - 1); } }

export { SEASON_MS, SEASON_0, seasonOf, seasonEnd } from './saisons.ts';
/** Pièces, diamants et coffre de fin de saison, selon le meilleur rang atteint pendant la saison. Le classement, lui, continue sans être remis à zéro. */
export const seasonReward = (peak: number) => { const t = Math.max(0, tierOf(peak) - 1); return { coins: 150 + 150 * t, gems: 3 * t, chest: t >= 6 ? 5 : t >= 4 ? 4 : t >= 2 ? 2 : 1 }; };
/** Meilleur rang de la saison en cours. La saison 1 avait commencé avant ce suivi : elle part du record du joueur. */
export function seasonTrack(p: Profile, n: number, r: LadderRow): number { const now = p.sp?.n === n ? p.sp.peak : n === 1 ? r.peak : r.rating, peak = Math.max(now, r.rating); if (p.sp?.n !== n || p.sp.peak !== peak) p.sp = { n, peak }; return peak; }
/** Clôt une saison jouée : range son bilan dans le profil et donne ses récompenses. Rien n'est retiré. */
export function closeSeason(p: Profile, row: SeasonRow): Gains {
  const g = noGains(), d = saison(row.season); grant(p, g, seasonReward(row.peak));
  if (d) { for (const [id, at] of [[d.balls[0], BALL_A], [d.balls[1], BALL_B]] as const) if (row.peak >= at && !p.balls[id]) { p.balls[id] = { lvl: 1 }; (row.won ??= []).push(id); } if (row.peak >= TITLE_AT && earn(p, d.title)) row.title = d.title; }
  row.g = g; p.seasons.unshift(row); return g;
}
