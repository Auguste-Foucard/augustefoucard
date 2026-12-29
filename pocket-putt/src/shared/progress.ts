/** Progression, économie et classement. Fonctions pures, appelées uniquement par le serveur (le client s'en sert pour afficher). */
import { CLASSICS, COURSES } from './courses.ts';
import { BALLS, BALL, BALL_MAX, MAX_STAT, POWERS, RARITIES, STATS, statCost, type PowerId, type Stat, type StatLevels } from './data.ts';

export interface MissionState { id: string; n: number; got: boolean }
export interface SeasonRow { season: number; ladder: string; rating: number; peak: number; w: number; l: number; league: string }
export interface Profile {
  v: number; coins: number; gems: number; xp: number; /** améliorations de Force et Précision (0 à 20) */ up: StatLevels;
  balls: Record<string, { lvl: number; cards: number }>; ball: string; trail: string; trails: string[]; avatar: string; avatars: string[]; title: string; titles: string[];
  powers: PowerId[]; chests: number[]; login: { day: number; streak: number };
  missions: { day: number; d: MissionState[]; week: number; w: MissionState[] };
  ach: Record<string, number>;
  tot: { games: number; wins: number; losses: number; rounds: number; fins: number; time: number; shots: number; hio: number; water: number; bounces: number; tours: number; tourWins: number; duo: number; dailies: number; streak: number; best: number; quits: number };
  best: Record<string, { t: number; s: number }>;
  partners: Record<string, { name: string; n: number; w: number }>;
  seasons: SeasonRow[];
  /** Apparence d'événement portée par-dessus la balle équipée ('' = aucune). */ skin: string; /** a commencé sa dernière partie : l'autre commencera la suivante */ led?: boolean;
  victory: string; victories: string[];
  ev: Record<string, { pts: number; m: Record<string, number>; got: string[] }>;
}
export const freshProfile = (): Profile => ({
  v: 1, coins: 200, gems: 5, xp: 0, up: { pow: 0, pre: 0 },
  balls: { atlas: { lvl: 1, cards: 0 } }, ball: 'atlas', trail: 'aucune', trails: ['aucune'], avatar: 'balle', avatars: ['balle', 'soleil', 'vague', 'feuille'], title: 'Apprenti', titles: ['Apprenti'],
  powers: ['ancrage', 'prisme'], chests: [0], login: { day: 0, streak: 0 }, missions: { day: 0, d: [], week: 0, w: [] }, ach: {},
  tot: { games: 0, wins: 0, losses: 0, rounds: 0, fins: 0, time: 0, shots: 0, hio: 0, water: 0, bounces: 0, tours: 0, tourWins: 0, duo: 0, dailies: 0, streak: 0, best: 0, quits: 0 },
  best: {}, partners: {}, seasons: [], skin: '', victory: 'confettis', victories: ['confettis'], ev: {},
});
/** Une mise à jour du jeu ajoute des champs mais ne retire jamais rien : les valeurs enregistrées priment toujours. */
export function hydrate(raw: Partial<Profile> & { stats?: Record<string, number> }): Profile {
  const f = freshProfile(), old = !raw.up && raw.stats ? convert(raw.stats) : null;
  return { ...f, ...raw, ...(old ? { coins: (raw.coins ?? f.coins) + old.coins } : {}), up: { ...f.up, ...old?.up, ...raw.up }, tot: { ...f.tot, ...raw.tot }, login: { ...f.login, ...raw.login }, missions: { ...f.missions, ...raw.missions } };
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
export const TITLES: Record<number, string> = { 5: 'Joueur du dimanche', 10: 'Habitué du green', 20: 'Fine gâchette', 35: 'Roi des bandes', 50: 'Maître du putt', 75: 'Virtuose', 100: 'Légende du club' };
export const AVATARS = ['balle', 'soleil', 'vague', 'feuille', 'montagne', 'flamme', 'flocon', 'couronne', 'engrenage', 'etoile', 'lune', 'cactus'];
const LEVEL_AVATAR: Record<number, string> = { 7: 'montagne', 14: 'cactus', 22: 'flamme', 30: 'flocon', 45: 'engrenage', 60: 'lune' };
export interface Gains { xp: number; coins: number; gems: number; chests: number[]; levels: number[]; unlocks: string[]; ach: string[]; ev?: number }
export const noGains = (): Gains => ({ xp: 0, coins: 0, gems: 0, chests: [], levels: [], unlocks: [], ach: [] });
export function grant(p: Profile, g: Gains, o: { xp?: number; coins?: number; gems?: number; chest?: number }) {
  if (o.coins) { p.coins += o.coins; g.coins += o.coins; }
  if (o.gems) { p.gems += o.gems; g.gems += o.gems; }
  if (o.chest !== undefined) { p.chests.push(o.chest); g.chests.push(o.chest); }
  if (o.xp) {
    const a = levelOf(p.xp).lvl; p.xp += o.xp; g.xp += o.xp; const b = levelOf(p.xp).lvl;
    for (let l = a + 1; l <= b; l++) {
      g.levels.push(l); p.coins += 40 + 6 * l; g.coins += 40 + 6 * l;
      if (l % 5 === 0) { const c = l % 20 === 0 ? 2 : l % 10 === 0 ? 1 : 0; p.chests.push(c); g.chests.push(c); }
      if (l % 10 === 0) { p.gems += 10; g.gems += 10; }
      if (TITLES[l]) { p.titles.push(TITLES[l]); g.unlocks.push('Titre « ' + TITLES[l] + ' »'); }
      if (LEVEL_AVATAR[l] && !p.avatars.includes(LEVEL_AVATAR[l])) { p.avatars.push(LEVEL_AVATAR[l]); g.unlocks.push('Nouvel avatar'); }
      for (const q of Object.values(POWERS)) if (q.level === l) g.unlocks.push('Pouvoir « ' + q.name + ' »');
    }
  }
}

// ------------------------------------------------------------ coffres, améliorations, boutique
export const CHESTS = [
  { name: 'Coffre en bois', coins: [40, 90], packs: 2, cards: [2, 4], w: [62, 28, 9, 1, 0], gems: 0 },
  { name: 'Coffre de cuivre', coins: [100, 200], packs: 3, cards: [2, 5], w: [44, 34, 17, 4.4, 0.6], gems: 0.25 },
  { name: 'Coffre royal', coins: [260, 480], packs: 4, cards: [3, 6], w: [26, 34, 27, 10.5, 2.5], gems: 1 },
];
export interface ChestLoot { type: number; coins: number; gems: number; cards: { id: string; n: number; isNew: boolean }[] }
export function openChest(p: Profile, i: number, rnd: () => number): ChestLoot | null {
  const type = p.chests[i], c = CHESTS[type];
  if (!c) return null;
  p.chests.splice(i, 1);
  const r = (a: number, b: number) => Math.floor(a + rnd() * (b - a + 1)), coins = r(c.coins[0], c.coins[1]), gems = rnd() < c.gems ? r(2, 5) : 0, cards: ChestLoot['cards'] = [];
  for (let k = 0; k < c.packs; k++) {
    let q = rnd() * 100, rar = 0; while (rar < 4 && (q -= c.w[rar]) > 0) rar++;
    const pool = BALLS.filter((b) => b.rar === rar && b.id !== 'atlas' && !cards.some((x) => x.id === b.id)), b = pool[Math.floor(rnd() * pool.length)];
    if (!b) continue;
    const n = rar >= 3 ? 1 : rar === 2 ? r(1, 2) : r(c.cards[0], c.cards[1]), own = p.balls[b.id];
    if (own) own.cards += n; else p.balls[b.id] = { lvl: 1, cards: n - 1 };
    cards.push({ id: b.id, n, isNew: !own });
  }
  p.coins += coins; p.gems += gems;
  return { type, coins, gems, cards };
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
  const cards = RARITIES[d.rar].cards[o.lvl], coins = RARITIES[d.rar].coins[o.lvl];
  if (o.cards < cards) return 'Il te manque ' + (cards - o.cards) + ' cartes.'; if (p.coins < coins) return 'Il te manque ' + (coins - p.coins) + ' pièces.';
  o.cards -= cards; p.coins -= coins; o.lvl++; return null;
}
export const VICTORIES: Record<string, { name: string; kind: 'confetti' | 'snow' | 'lights' | 'gifts'; colors: string[] }> = { confettis: { name: 'Confettis', kind: 'confetti', colors: ['#e8473a', '#f6d23b', '#3fa9dc', '#5cb257', '#ffffff'] } };
export const TRAILS: Record<string, { name: string; colors: string[]; price: number; cur: 'coins' | 'gems'; ev?: boolean }> = {
  aucune: { name: 'Aucune', colors: [], price: 0, cur: 'coins' }, craie: { name: 'Craie', colors: ['#ffffff'], price: 300, cur: 'coins' }, herbe: { name: 'Brins d’herbe', colors: ['#d8f58a', '#7ec44c'], price: 500, cur: 'coins' },
  ecume: { name: 'Écume', colors: ['#dff6ff', '#7cc8ec'], price: 800, cur: 'coins' }, bonbon: { name: 'Bonbon', colors: ['#ff9ec4', '#fff', '#8fe0d0'], price: 1500, cur: 'coins' },
  etincelle: { name: 'Étincelles', colors: ['#ffe27a', '#ff9d3c', '#e8473a'], price: 25, cur: 'gems' }, confettis: { name: 'Confettis', colors: ['#e8473a', '#f6d23b', '#3fa9dc', '#5cb257'], price: 40, cur: 'gems' }, aurore: { name: 'Aurore', colors: ['#7ff0c0', '#8fb5ff', '#d59bff'], price: 70, cur: 'gems' },
};
export const AVATAR_PRICE: Record<string, number> = { etoile: 30, couronne: 80 };
export function buy(p: Profile, kind: string, id: string): string | null {
  if (kind === 'trail') {
    const t = TRAILS[id]; if (!t || t.ev) return 'Article inconnu.'; if (p.trails.includes(id)) return 'Déjà possédé.';
    if (p[t.cur] < t.price) return t.cur === 'gems' ? 'Pas assez de jetons.' : 'Pas assez de pièces.'; p[t.cur] -= t.price; p.trails.push(id); p.trail = id; return null;
  }
  const c = AVATAR_PRICE[id]; if (kind !== 'avatar' || !c) return 'Article inconnu.'; if (p.avatars.includes(id)) return 'Déjà possédé.';
  if (p.gems < c) return 'Pas assez de jetons.'; p.gems -= c; p.avatars.push(id); p.avatar = id; return null;
}

// ------------------------------------------------------------ missions, succès, connexion quotidienne
export const dayOf = (ms: number) => Math.floor((ms + 3600e3) / 864e5); // journée à l'heure d'hiver de Paris
export const weekOf = (ms: number) => Math.floor((dayOf(ms) + 3) / 7);
type Key = 'play' | 'win' | 'fin' | 'bounce' | 'friend' | 'power' | 'under' | 'daily' | 'tour';
interface MissionDef { name: string; key: Key; goal: number; coins: number; xp: number; chest?: number; gems?: number }
export const MISSIONS: Record<string, MissionDef> = {
  play3: { name: 'Joue 3 matchs', key: 'play', goal: 3, coins: 60, xp: 30 }, win2: { name: 'Gagne 2 matchs', key: 'win', goal: 2, coins: 90, xp: 40 }, fin6: { name: 'Rentre 3 balles', key: 'fin', goal: 3, coins: 60, xp: 30 },
  bounce30: { name: 'Fais 30 rebonds', key: 'bounce', goal: 30, coins: 60, xp: 30 }, friend1: { name: 'Joue un match avec un ami', key: 'friend', goal: 1, coins: 100, xp: 50 }, power4: { name: 'Utilise 4 pouvoirs', key: 'power', goal: 4, coins: 60, xp: 30 },
  under2: { name: 'Rentre 2 balles en 2 tirs ou moins', key: 'under', goal: 2, coins: 100, xp: 50 }, daily1: { name: 'Tente le défi quotidien', key: 'daily', goal: 1, coins: 60, xp: 30 },
  wPlay: { name: 'Joue 20 matchs', key: 'play', goal: 20, coins: 300, xp: 150, chest: 1 }, wWin: { name: 'Gagne 10 matchs', key: 'win', goal: 10, coins: 400, xp: 200, chest: 1 }, wFriend: { name: 'Joue 6 matchs avec un ami', key: 'friend', goal: 6, coins: 300, xp: 200, gems: 5 }, wTour: { name: 'Termine un tournoi', key: 'tour', goal: 1, coins: 250, xp: 150, gems: 5 },
};
const DAILY = ['play3', 'win2', 'fin6', 'bounce30', 'friend1', 'power4', 'under2', 'daily1'];
export function refreshMissions(p: Profile, now: number): boolean {
  const d = dayOf(now), w = weekOf(now); let ch = false;
  if (p.missions.day !== d) { p.missions.day = d; p.missions.d = [0, 3, 6].map((o) => ({ id: DAILY[(d * 3 + o + (d % 2)) % DAILY.length], n: 0, got: false })); ch = true; }
  if (p.missions.week !== w) { p.missions.week = w; p.missions.w = ['wPlay', 'wWin', 'wFriend', 'wTour'].map((id) => ({ id, n: 0, got: false })); ch = true; }
  return ch;
}
export function track(p: Profile, now: number, k: Partial<Record<Key, number>>) {
  refreshMissions(p, now);
  for (const m of [...p.missions.d, ...p.missions.w]) { const d = MISSIONS[m.id]; if (d) m.n = Math.min(d.goal, m.n + (k[d.key] ?? 0)); }
}
export function claimMission(p: Profile, id: string, now: number): Gains | null {
  refreshMissions(p, now);
  const m = [...p.missions.d, ...p.missions.w].find((q) => q.id === id), d = MISSIONS[id];
  if (!m || !d || m.got || m.n < d.goal) return null;
  m.got = true; const g = noGains(); grant(p, g, { coins: d.coins, xp: d.xp, gems: d.gems, chest: d.chest }); return g;
}
export function claimLogin(p: Profile, now: number): Gains | null {
  const d = dayOf(now); if (p.login.day === d) return null;
  p.login.streak = p.login.day === d - 1 ? p.login.streak + 1 : 1; p.login.day = d;
  const k = (p.login.streak - 1) % 7, g = noGains(); grant(p, g, { coins: 50 + 20 * k, gems: k === 6 ? 5 : 0, chest: k === 6 ? 1 : k === 2 || k === 4 ? 0 : undefined }); return g;
}
export const ownedBalls = (p: Profile) => BALLS.filter((b) => p.balls[b.id]).length;
export const ACH: Record<string, { name: string; desc: string; ok: (p: Profile) => boolean; coins: number }> = {
  first: { name: 'Première balle', desc: 'Termine un match', ok: (p) => p.tot.games >= 1, coins: 50 }, win1: { name: 'Goût de la victoire', desc: 'Gagne un match', ok: (p) => p.tot.wins >= 1, coins: 80 },
  hio: { name: 'Trou en un', desc: 'Rentre la balle en un seul tir', ok: (p) => p.tot.hio >= 1, coins: 150 }, hio25: { name: 'Sniper', desc: '25 trous en un', ok: (p) => p.tot.hio >= 25, coins: 600 },
  duo10: { name: 'Inséparables', desc: '10 matchs en duo avec un ami', ok: (p) => p.tot.duo >= 10, coins: 200 }, duo100: { name: 'Vieux complices', desc: '100 matchs en duo avec un ami', ok: (p) => p.tot.duo >= 100, coins: 1000 },
  streak5: { name: 'En feu', desc: '5 victoires d’affilée', ok: (p) => p.tot.best >= 5, coins: 250 }, streak10: { name: 'Intouchable', desc: '10 victoires d’affilée', ok: (p) => p.tot.best >= 10, coins: 700 },
  win50: { name: 'Compétiteur', desc: '50 victoires', ok: (p) => p.tot.wins >= 50, coins: 500 }, win250: { name: 'Machine à gagner', desc: '250 victoires', ok: (p) => p.tot.wins >= 250, coins: 1500 },
  bounce500: { name: 'Billard', desc: '500 rebonds', ok: (p) => p.tot.bounces >= 500, coins: 250 }, water20: { name: 'Pieds mouillés', desc: '20 balles à l’eau', ok: (p) => p.tot.water >= 20, coins: 100 },
  tour1: { name: 'Champion du jour', desc: 'Remporte un tournoi', ok: (p) => p.tot.tourWins >= 1, coins: 400 }, tour10: { name: 'Vitrine pleine', desc: 'Remporte 10 tournois', ok: (p) => p.tot.tourWins >= 10, coins: 1500 },
  tour_plus: { name: 'Explorateur', desc: 'Termine 25 parcours différents', ok: (p) => COURSES.filter((c) => p.best[c.id]).length >= 25, coins: 600 },
  tour_all: { name: 'Grand tour', desc: 'Termine les 10 parcours classiques', ok: (p) => CLASSICS.every((c) => p.best[c.id]), coins: 400 }, balls10: { name: 'Collectionneur', desc: 'Possède 10 balles', ok: (p) => ownedBalls(p) >= 10, coins: 300 },
  balls30: { name: 'Collection complète', desc: 'Possède les 30 balles', ok: (p) => ownedBalls(p) >= BALLS.length, coins: 3000 }, stat20: { name: 'Spécialiste', desc: 'Entraîne la Force ou la Précision au maximum', ok: (p) => STATS.some((s) => p.up[s] >= MAX_STAT), coins: 1000 },
};
export function checkAch(p: Profile, g: Gains, now: number) { for (const [id, a] of Object.entries(ACH)) if (!p.ach[id] && a.ok(p)) { p.ach[id] = now; g.ach.push(a.name); grant(p, g, { coins: a.coins, xp: 25 }); } }

// ------------------------------------------------------------ classement
export type Ladder = 'duel' | 'duo' | 'ffa' | 'tour' | 'bots';
export const LADDERS: Record<Ladder, string> = { duel: 'Duel 1v1', duo: 'Duo 2v2', ffa: 'Chacun pour soi', tour: 'Tournois', bots: 'Ligue solo' };
/** Libellé d'un classement, y compris celui des duos d'amis, qui n'appartient pas à un seul joueur. */
export const ladderName = (l: string) => (l === 'duos' ? 'Ligue duo' : LADDERS[l as Ladder] ?? l);
export interface LadderRow { rating: number; peak: number; w: number; l: number; streak: number; best: number }
export const freshRow = (l: Ladder): LadderRow => ({ rating: l === 'tour' ? 0 : 1000, peak: l === 'tour' ? 0 : 1000, w: 0, l: 0, streak: 0, best: 0 });
export const LEAGUES: [string, number, string][] = [['Bronze', 800, '#b87444'], ['Argent', 1100, '#9aa9b5'], ['Or', 1220, '#e0a92a'], ['Platine', 1350, '#4fb3a5'], ['Diamant', 1500, '#4d8fe0'], ['Master', 1680, '#a1479f'], ['Légende', 1880, '#d9432f']];
/** Points de tournoi ramenés à l'échelle des autres classements. */
export const tourElo = (pts: number) => 900 + pts;
/** Ligue, division et avancée vers la suivante. Les tournois comptent des points : leur échelle est décalée. */
export function leagueOf(rating: number, l: Ladder = 'duel') {
  const r = l === 'tour' ? tourElo(rating) : rating; let i = LEAGUES.length - 1; while (i > 0 && r < LEAGUES[i][1]) i--;
  const [name, lo, color] = LEAGUES[i];
  if (i === LEAGUES.length - 1) return { i, name, div: '', color, pct: 1, next: 0, label: name };
  const span = (LEAGUES[i + 1][1] - lo) / 3, k = Math.max(0, Math.min(2, Math.floor((r - lo) / span))), into = r - lo - k * span, div = ['III', 'II', 'I'][k];
  return { i, name, div, color, pct: Math.max(0, Math.min(1, into / span)), next: Math.ceil(span - into), label: name + ' ' + div };
}
/** Contre des bots, chaque match pèse moins à partir de Diamant : une série de chance ne suffit pas à atteindre le sommet. */
export const botK = (rating: number) => (rating < 1350 ? 24 : rating < 1500 ? 20 : 14);
/** Points d'un tournoi selon la place (0 = premier tour, 3 = victoire). La mise monte avec le grade : en haut, il faut aller loin pour progresser. */
export const tourGain = (rank: number, k: number, pts: number) => Math.round([4, 12, 24, 40][rank] * k) - [0, 3, 6, 10, 14, 18, 22][leagueOf(pts, 'tour').i];
/** Elo classique. K = 32, puis 24 après 30 matchs et 16 après 100. */
export const kFactor = (games: number) => (games < 30 ? 32 : games < 100 ? 24 : 16);
export const eloDelta = (mine: number, theirs: number, score: number, k: number) => Math.round(k * (score - 1 / (1 + Math.pow(10, (theirs - mine) / 400))));
export function applyRow(r: LadderRow, d: number, won: boolean) { r.rating = Math.max(0, r.rating + d); r.peak = Math.max(r.peak, r.rating); if (won) { r.w++; r.streak = Math.max(1, r.streak + 1); r.best = Math.max(r.best, r.streak); } else { r.l++; r.streak = Math.min(-1, r.streak - 1); } }

export const SEASON_MS = 28 * 864e5, SEASON_0 = Date.UTC(2026, 11, 27, 23);
export const seasonOf = (now: number) => Math.max(1, Math.floor((now - SEASON_0) / SEASON_MS) + 1);
export const seasonEnd = (s: number) => SEASON_0 + s * SEASON_MS;
export const seasonReset = (r: number, l: Ladder) => (l === 'tour' ? 0 : Math.round(1000 + (r - 1000) * 0.5));
export const seasonReward = (league: number) => ({ coins: 150 + 150 * league, gems: 3 * league, chest: league >= 4 ? 2 : league >= 2 ? 1 : 0 });
