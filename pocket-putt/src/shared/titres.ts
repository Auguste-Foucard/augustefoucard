/**
 * Titres : purement cosmétiques. Leur rareté ne dit rien de leur sérieux.
 * Presque tous se trouvent dans les coffres, rarement. Seuls quelques paliers de niveau et les exploits exceptionnels en donnent un directement. Un titre qu'on n'a pas n'est jamais montré, ni compté, ni annoncé par le jeu.
 */
import type { Profile } from './progress.ts';
import { EXPLOITS, exploits, PAUSE } from './exploits.ts';

/** Titres inspirés des niveaux. Seuls les grands paliers sont offerts, les autres sont dans les coffres. */
export const NIVEAUX: Record<number, string> = {
  2: 'Petit poussin', 3: 'Puceau', 4: 'Cousin éloigné', 5: 'Joueur du dimanche', 6: 'Moule à gaufres', 8: 'Canard', 9: 'Slip kangourou', 10: 'Habitué du green', 12: 'Expert en rien', 13: 'Touriste', 14: 'Grille-pain', 16: 'Gratte-bunker', 17: 'Patate chaude', 18: 'Beau-frère',
  20: 'Fine gâchette', 22: 'Papi flingueur', 24: 'Claquettes-putter', 25: 'Le Jnoune', 27: 'Baron du barbecue', 30: 'Le Dominant', 33: 'Turbo-tonton', 35: 'Roi des bandes', 38: 'Sa Majesté Jean-Mi', 40: 'Boss final', 42: 'Général Cornichon', 45: 'Patron du green', 48: 'Grand Manitou',
  50: 'Maître du putt', 55: 'Monument historique', 60: 'Intouchable', 65: 'Dinosaure certifié', 70: 'Relique sacrée', 75: 'Virtuose', 80: 'Retraité de choc', 90: 'Terreur du 18', 95: 'Presque légendaire', 100: 'Légende du club',
};
const PALIERS = [10, 25, 50, 75, 100];
export const TITLES: Record<number, string> = Object.fromEntries(PALIERS.map((l) => [l, NIVEAUX[l]]));
const COFFRES: string[][] = [
  ['Pigeon', 'Tonton putt', 'Main gauche', 'Stagiaire', 'Roi du râteau', 'Chèvre certifiée', 'Balle perdue', 'Merguez', 'Tombé à l’eau', 'Joueur du goûter', 'Chips molle', 'Poulet rôti', 'Camembert coulant', 'Chaussette seule', 'Roi du kebab', 'Biscotte', 'Tracteur', 'Boudin', 'Pelle à tarte', 'Concombre'],
  ['Le Mytho', 'Rage quit', 'Zinzin du putt', 'Coup de bol', 'Pas fait exprès', 'La Daronne', 'Excuse officielle', 'Lunettes sales', 'Ministre du gras', 'Hamster nerveux', 'Docteur en sieste', 'Cassoulet atomique', 'Vendeur de tapis', 'Loutre de combat', 'Clown de service', 'Dentiste du green'],
  ['Le Parrain', 'Sang-froid', 'Tueur silencieux', 'Bête de foire', 'Le Boucher', 'Casse-moral', 'Sans pitié', 'Le Cerveau', 'Ninja du gazon', 'Baguette tactique', 'Canapé vivant', 'Licorne en crise', 'Chihuahua enragé', 'Croissant d’élite', 'Maman est fière', 'Ingénieur raclette', 'Espion du PMU'],
  ['Prédateur', 'Démon du green', 'Main d’or', 'Le Cauchemar', 'L’Inarrêtable', 'Briseur de rêves', 'Même pas visé', 'Il a triché ?', 'Gourou du gravier', 'Poney légendaire', 'Frigo hanté', 'Sanglier cosmique', 'Duc du camping-car', 'Colonel Raclette'],
  ['Empereur du putt', 'Maître du chaos', 'L’Élu', 'Seigneur des ombres', 'Le trou m’adore', 'Légende du camping', 'Dentifrice divin', 'Pigeon suprême', 'Baleine en tongs', 'Micro-ondes sacré'],
  ['Dieu du putt', 'Le Dernier Boss', 'Hors catégorie', 'Le Trou, c’est moi', 'Terreur du green', 'Prout cosmique', 'Concombre éternel', 'Jean-Michel Ultime', 'Empereur des moules', 'Chaussette divine'],
];

/** Un tir, tel qu'il s'est vraiment passé : recalculé par le moteur après la rencontre. */
export interface Coup {
  /** force demandée, en % */ p: number; /** rang du tir dans la manche */ n: number; bounces: number; wet: boolean; holed: boolean; /** a fait le tour du trou sans entrer */ lip: boolean; /** distances au trou, avant et après */ d0: number; d1: number; /** distance entre départ et arrivée */ far: number; sand: boolean; ice: boolean; portal: boolean;
  /** balles adverses touchées, coulées, éliminées, et envoyées dans le trou */ hit: number; sunk: number; kill: number; gift: number; /** balles alliées coulées, ou envoyées dans le trou */ oops: number; help: number;
}
/** Ce qui s'est passé pour un joueur dans une rencontre terminée. */
export interface Faits {
  shots: Coup[]; win: boolean; mode: string; /** face à au moins un vrai joueur */ real: boolean; /** avec un vrai coéquipier */ mate: boolean; /** manches gagnées par son camp et par l'autre */ mine: number; theirs: number; /** manches à la suite, sans tie-break : 1 gagnée, 0 nulle, -1 perdue */ rounds: number[];
  /** ses tirs par manche, et s'il a rentré sa balle */ card: { shots: number; holed: boolean }[]; /** trous en un de la rencontre */ hio: number; /** atouts utilisés */ used: number; /** adversaire le mieux classé moins lui, avant la rencontre */ gap: number; /** son classement après */ elo: number;
  /** tie-break : écart avec le meilleur adversaire, négatif s'il a gagné */ tie: number | null; /** un adversaire a rentré une balle au moins une fois */ foeIn: boolean; /** sa balle : coulée ou éliminée par un adversaire, rentrée par un adversaire */ victim: number; gifted: number; /** même titre, même balle qu'un adversaire */ twin: boolean; clone: boolean;
  /** heure de Paris */ hour: number; day: number; month: number; wday: number;
}
type Secret = [titre: string, rarete: number, si: (f: Faits, p: Profile) => boolean];
const n = (l: Coup[], f: (c: Coup) => boolean) => l.reduce((a, c) => a + (f(c) ? 1 : 0), 0), sum = (l: Coup[], k: 'hit' | 'sunk' | 'kill' | 'gift' | 'oops' | 'help') => l.reduce((a, c) => a + c[k], 0), odd = (p: Profile, k: string) => p.odd[k] ?? 0;
/** Exploits et ridicules d'une rencontre. */
const PARTIE: Secret[] = [
  // Les ratés
  ['Sous-marin', 1, (f) => n(f.shots, (c) => c.wet) >= 3], ['Titanic', 3, (f) => n(f.shots, (c) => c.wet) >= 6], ['Départ canon', 1, (f) => f.shots.some((c) => c.n === 1 && c.wet && c.p >= 85)], ['GPS en panne', 1, (f) => f.shots.some((c) => !c.wet && c.d1 - c.d0 > 200)],
  ['Boomerang humain', 2, (f) => f.shots.some((c) => !c.wet && !c.holed && c.p >= 40 && c.far < 12)], ['Chatouilleur', 0, (f) => f.shots.some((c) => c.p > 0 && c.p <= 4 && !c.holed)], ['Peur du trou', 1, (f) => f.shots.some((c) => c.lip && !c.holed)], ['Marabouté', 3, (f) => n(f.shots, (c) => c.lip && !c.holed) >= 2],
  ['Chirurgien myope', 1, (f) => n(f.shots, (c) => c.d0 < 45 && !c.holed) >= 3], ['Zéro pointé', 0, (f) => !f.win && f.card.length > 1 && f.card.every((c) => !c.holed)], ['Erreur 404', 2, (f) => f.card.some((c) => c.shots >= 10 && !c.holed)], ['Escargot pressé', 1, (f) => f.card.some((c) => c.shots >= 9 && c.holed)],
  ['Cure de sable', 1, (f) => n(f.shots, (c) => c.sand) >= 3], ['Pingouin perdu', 1, (f) => n(f.shots, (c) => c.ice) >= 4], ['Honte nationale', 2, (f) => !f.win && f.gap <= -400], ['Pris dans la porte', 1, (f) => f.shots.some((c) => c.portal && c.d1 > c.d0 + 40)],
  // Le bazar
  ['Boule de flipper', 1, (f) => f.shots.some((c) => c.bounces >= 9)], ['Machine à laver', 3, (f) => f.shots.some((c) => c.bounces >= 15)], ['Bourrin', 0, (f) => n(f.shots, (c) => c.p >= 97) >= 5], ['Petit joueur', 2, (f) => f.win && f.shots.length > 3 && f.shots.every((c) => c.p < 50)],
  ['Auto-tamponneuse', 1, (f) => sum(f.shots, 'hit') >= 5], ['Donateur généreux', 3, (f) => sum(f.shots, 'gift') > 0], ['Traître', 2, (f) => sum(f.shots, 'oops') > 0], ['Livreur à domicile', 2, (f) => sum(f.shots, 'help') > 0], ['Videur de boîte', 2, (f) => sum(f.shots, 'sunk') + sum(f.shots, 'kill') >= 2],
  ['Croque-mort', 4, (f) => sum(f.shots, 'sunk') + sum(f.shots, 'kill') >= 4], ['Souffre-douleur', 1, (f) => f.victim >= 2], ['Assisté', 3, (f) => f.gifted > 0], ['Panier percé', 0, (f) => !f.win && f.used >= 2], ['Jumeau maléfique', 2, (f) => f.twin], ['Copieur', 1, (f) => f.clone],
  // Les vrais exploits, avec un nom pas toujours à la hauteur
  ['Prof de billard', 2, (f) => f.shots.some((c) => c.holed && c.bounces >= 4)], ['Accident géométrique', 4, (f) => f.shots.some((c) => c.holed && c.bounces >= 8)], ['Suspect numéro 1', 3, (f) => f.hio >= 2], ['Aspirateur à trous', 5, (f) => f.hio >= 3], ['Sniper en tongs', 2, (f) => f.shots.some((c) => c.holed && c.d0 > 420)],
  ['Caillou en or', 3, (f) => f.win && f.gap >= 300], ['Miraculé', 1, (f) => f.win && f.rounds[0] === -1], ['Sans pitié ni gêne', 2, (f) => f.win && f.theirs === 0 && !f.foeIn], ['Au poil de nez', 3, (f) => f.win && f.tie !== null && f.tie > -6], ['À un cheveu', 3, (f) => !f.win && f.tie !== null && f.tie < 6],
  // Il fallait porter le bon titre
  ['Plus puceau', 3, (f, p) => p.title === 'Puceau' && f.hio > 0], ['Canard laqué', 2, (f, p) => p.title === 'Canard' && f.shots.some((c) => c.wet)], ['Daron fatigué', 2, (f, p) => p.title === 'Le Daron' && !f.win && f.mine === 0], ['Mytho démasqué', 2, (f, p) => ['Le Mytho', 'Intouchable', 'L’Inarrêtable'].includes(p.title) && !f.win], ['Touriste perdu', 1, (f, p) => p.title === 'Touriste' && f.shots.some((c) => c.d1 > c.d0 + 150)],
  // Le calendrier et la pendule
  ['Insomniaque', 1, (f) => f.hour >= 2 && f.hour < 5], ['Lève-tôt suspect', 2, (f) => f.hour === 5], ['Pause pipi', 0, (f) => f.hour === 10], ['Digestion en cours', 0, (f) => f.hour === 13 && f.win], ['Réveillon tout seul', 4, (f) => f.month === 1 && f.day === 1 && f.hour < 3], ['Poisson d’avril', 3, (f) => f.month === 4 && f.day === 1], ['Chat noir', 4, (f) => f.day === 13 && f.wday === 5 && !f.win], ['Cœur à prendre', 3, (f) => f.month === 2 && f.day === 14],
  ['Compte rond', 3, (f) => f.elo % 100 === 0], ['Un, deux, trois', 5, (f) => f.elo === 1234], ['Hacker du dimanche', 5, (f) => f.elo === 1337],
];
/** Ce qui s'accumule, exprès ou non. */
const TOUJOURS: [titre: string, rarete: number, si: (p: Profile) => boolean][] = [
  ['Plombier', 1, (p) => p.tot.water >= 25], ['Poisson rouge', 3, (p) => p.tot.water >= 150], ['Ping-pong', 1, (p) => p.tot.bounces >= 500], ['Balle en caoutchouc', 3, (p) => p.tot.bounces >= 5000], ['Paillasson', 1, (p) => odd(p, 'down') >= 5], ['Punching-ball', 3, (p) => odd(p, 'down') >= 10], ['Perdant magnifique', 2, (p) => p.tot.losses >= 100],
  ['Abonné', 0, (p) => p.tot.games >= 50], ['Meuble du club', 2, (p) => p.tot.games >= 300], ['Fossile vivant', 4, (p) => p.tot.games >= 1000], ['Sans vie sociale', 3, (p) => odd(p, 'today') >= 30], ['Trop chaud', 2, (p) => p.tot.best >= 8], ['Volcan en éruption', 4, (p) => p.tot.best >= 15], ['Porte-bonheur', 2, (p) => p.tot.hio >= 25], ['Trou noir', 5, (p) => p.tot.hio >= 250],
  ['Picsou', 2, (p) => p.coins >= 20000], ['Fauché', 1, (p) => p.coins < 10 && p.tot.games > 3], ['Croqueur de diamants', 3, (p) => p.gems >= 400], ['Dresseur de balles', 2, (p) => Object.keys(p.balls).length >= 30], ['Crise d’identité', 1, (p) => odd(p, 'title') >= 15], ['Photogénique', 1, (p) => odd(p, 'photo') >= 3], ['Pipelette', 1, (p) => odd(p, 'talk') >= 100],
  ['Concierge', 1, (p) => odd(p, 'watch') >= 5], ['Gardien d’immeuble', 3, (p) => odd(p, 'watch') >= 40], ['Agent immobilier', 2, (p) => Object.keys(p.best).length >= 80], ['Marteau-piqueur', 2, (p) => odd(p, 'full') >= 100], ['Poissard', 1, (p) => odd(p, 'poor') >= 10], ['Accro aux coffres', 2, (p) => odd(p, 'open') >= 60], ['Cambrioleur', 4, (p) => odd(p, 'open') >= 300], ['Assidu louche', 2, (p) => p.login.streak >= 14], ['Meilleur ami', 1, (p) => Object.values(p.partners).some((x) => x.n >= 20)],
];
const RAR = new Map<string, number>([['Apprenti', 0], ...COFFRES.flatMap((l, r) => l.map((t): [string, number] => [t, r])), ...PARTIE.map(([t, r]): [string, number] => [t, r]), ...TOUJOURS.map(([t, r]): [string, number] => [t, r]), ...Object.entries(NIVEAUX).map(([k, t]): [string, number] => { const l = Number(k); return [t, l >= 100 ? 5 : l >= 75 ? 4 : l >= 50 ? 3 : l >= 30 ? 2 : l >= 16 ? 1 : 0]; })]);
/** Rareté d'un titre ; ceux des événements sont légendaires. */
export const titleRar = (t: string): number => XRAR.get(t) ?? RAR.get(t) ?? 3;
/** Les exploits restent secrets : ils ne sont pas dans `allTitles`, donc jamais portés par un joueur virtuel ni trouvés dans un coffre. */
const XRAR = new Map(EXPLOITS.map((e) => [e.t, e.r]));
export const allTitles = () => [...RAR.keys()];
export const SECRETS = [...PARTIE.map((x) => x[0]), ...TOUJOURS.map((x) => x[0])];
/** Un exploit ne donne son titre sur-le-champ qu'à partir de Mythique : une partie ordinaire n'en rapporte pas. */
const EXPLOIT = 4;
/** Titres trouvés dans les coffres, de Commun à Ancestral : tous ceux qui ne se gagnent pas autrement. */
export const CHEST_TITLES: string[][] = COFFRES.map((l, r) => [...l, ...[...Object.entries(NIVEAUX).filter(([k]) => !TITLES[Number(k)]).map(([, t]) => t), ...PARTIE.filter((x) => x[1] < EXPLOIT).map((x) => x[0]), ...TOUJOURS.filter((x) => x[1] < EXPLOIT).map((x) => x[0])].filter((t) => RAR.get(t) === r)]);
/** Donne un titre : il rejoint la collection et attend sa révélation. */
export function earn(p: Profile, t: string): boolean { if (p.titles.includes(t)) return false; p.titles.push(t); (p.fresh ??= []).push(t); return true; }
/** Cherche les titres mérités, avec ou sans rencontre. */
export function discover(p: Profile, f?: Faits) {
  const had = p.titles.length;
  if (f) { p.odd.down = f.win ? 0 : odd(p, 'down') + 1; p.odd.full = odd(p, 'full') + n(f.shots, (c) => c.p >= 99); for (const [t, r, si] of PARTIE) if (r >= EXPLOIT && !p.titles.includes(t) && si(f, p)) earn(p, t); }
  // Au plus une révélation par rencontre : ce qui s'ajoute attend la suivante.
  if (f && p.titles.length > had) { exploits(p, f, earn, true); return; }
  if (f && exploits(p, f, earn)) return;
  if (f && odd(p, 'gap') < PAUSE) return;
  for (const [t, r, si] of TOUJOURS) if (r >= EXPLOIT && !p.titles.includes(t) && si(p)) { earn(p, t); if (f) { p.odd.gap = 0; return; } }
}
/** Titre d'un adversaire virtuel : toujours le même pour un même joueur, choisi parmi ceux que son niveau rend crédibles. */
export function botTitle(id: string, lvl: number): string {
  let h = 7; for (const c of id) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0; const top = lvl < 8 ? 0 : lvl < 16 ? 1 : lvl < 30 ? 2 : lvl < 50 ? 3 : lvl < 75 ? 4 : 5, l = allTitles().filter((t) => { const r = titleRar(t); return r <= top && r >= top - 2 && !Object.entries(NIVEAUX).some(([k, v]) => v === t && Number(k) > lvl); });
  return l[h % l.length];
}
