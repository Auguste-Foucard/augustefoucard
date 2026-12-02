// MIMO V1 — équilibrage : boutique (8 machines, du plus simple au plus élaboré), améliorations, niveau, journée.
// Aucune mission, aucun ordre d'achat : tout est visible, tout s'achète dès qu'on a les points.

export const START_PTS = 120;

/** Machines : position dans la chambre (x, mètres), prix, description courte. */
export const SHOP = [
  { id: 'rouleaux', x: 0.8, price: 100, name: 'Rouleaux mécaniques', icon: 'rollers', desc: 'Dépose Mimo dans l\'entonnoir : deux rouleaux rembourrés le font passer entre eux. Le tissu s\'use un peu.' },
  { id: 'presse', x: 3.0, price: 180, name: 'Presse à mousse', icon: 'press', desc: 'Pose Mimo sous le plateau, appuie sur le bouton : sa mousse se tasse et il s\'aplatit.' },
  { id: 'convoyeur', x: 7, price: 300, name: 'Convoyeur industriel', icon: 'belt', desc: 'Un tapis roulant sous les machines : il déplace Mimo et les pièces d\'une machine à l\'autre.' },
  { id: 'compression', x: 5.2, price: 450, name: 'Machine de compression', icon: 'squeeze', desc: 'Deux plaques se resserrent sur les côtés : Mimo prend une forme de bloc.' },
  { id: 'couseuse', x: -1.0, price: 600, name: 'Machine à coudre', icon: 'sew', desc: 'Remet les pièces déposées dans son panier et coud des pièces de tissu sur l\'usure.' },
  { id: 'demontage', x: 7.4, price: 850, name: 'Machine de démontage', icon: 'screw', desc: 'Deux bras dévissent les rivets en laiton : oreilles, bras, clé de remontage.' },
  { id: 'effilocheuse', x: 9.6, price: 1200, name: 'Effilocheuse', icon: 'comb', desc: 'Des peignes arrachent la mousse : il ne reste que son cœur mécanique et sa plaque de visage.' },
  { id: 'recycleur', x: 11.75, price: 1600, name: 'Recycleur de matériaux', icon: 'recycle', desc: 'Avale mousse, tissu et pièces, produit des points même hors ligne, et peut reformer Mimo en mousse recyclée.' },
];
export const byId = (id) => SHOP.find((m) => m.id === id);
/** Mode d'emploi court de chaque machine (affiché quand on la touche sans que Mimo soit dedans). */
export const HOW = { rouleaux: 'Dépose Mimo dans l\'entonnoir, en haut des rouleaux.', presse: 'Pose Mimo sous la presse, puis touche le bouton.', convoyeur: 'Le bouton change le sens du tapis, ou l\'arrête.', compression: 'Pose Mimo entre les plaques, puis touche le bouton.', couseuse: 'Pose Mimo sur le tapis rond, puis touche le bouton. Les pièces détachées vont dans le panier.', demontage: 'Pose Mimo sous les bras, puis touche le bouton.', effilocheuse: 'Pose Mimo sous la cloche, puis touche le bouton.', recycleur: 'Pousse les morceaux devant : ils deviennent des points. Avec 4 matières, Mimo fragmenté y est reformé.' };

export const UPGRADES = {
  rouleaux: [{ price: 220, name: 'Rouleaux crantés', desc: 'Chaque passage rapporte le double.' }],
  presse: [{ price: 320, name: 'Cycle automatique', desc: 'La presse descend toute seule quand Mimo est dessous.' }, { price: 700, name: 'Plateau large', desc: 'Pression plus forte, points doublés.' }],
  convoyeur: [{ price: 420, name: 'Moteur rapide', desc: 'Le tapis va deux fois plus vite.' }, { price: 800, name: 'Arrêts automatiques', desc: 'Le tapis s\'arrête sous une machine automatique le temps qu\'elle travaille.' }],
  compression: [{ price: 520, name: 'Cycle automatique', desc: 'Les plaques se resserrent toutes seules quand Mimo est entre elles.' }, { price: 950, name: 'Vérins renforcés', desc: 'Compression plus marquée, points doublés.' }],
  couseuse: [{ price: 450, name: 'Fil renforcé', desc: 'Chaque pièce cousue efface davantage l\'usure.' }],
  demontage: [{ price: 900, name: 'Double tournevis', desc: 'Deux pièces dévissées à chaque cycle.' }],
  effilocheuse: [{ price: 1300, name: 'Peignes fins', desc: 'Plus de mousse arrachée par passage, points augmentés.' }],
  recycleur: [{ price: 1100, name: 'Tri rapide', desc: 'Le stock de matière est transformé deux fois plus vite.' }, { price: 2400, name: 'Production continue', desc: 'Produit des points en permanence, même sans matière, même hors ligne.' }],
};
export const OFFLINE_CAP_H = 8;
/** Production du recycleur : secondes par unité de matière, points par unité, points/minute en continu. */
export const recRate = (lv) => ({ sec: lv >= 2 ? 3 : 6, pts: 8, passive: lv >= 3 ? 6 : 0 });

/** Niveau : il monte avec tous les points gagnés. */
export const levelNeed = (n) => Math.round(90 * Math.pow(n, 1.5));
export function levelOf(earned) { let n = 1; while (earned >= levelNeed(n) && n < 99) n++; return n; }
export const levelProg = (earned) => { const n = levelOf(earned); const a = n > 1 ? levelNeed(n - 1) : 0, b = levelNeed(n); return Math.max(0, Math.min(1, (earned - a) / (b - a))); };

/** Journée : 6 minutes réelles. 0 = 7 h du matin. Mimo se couche à 21 h, se lève à 7 h. */
export const DAY_LEN = 360;
export const hourOf = (f) => (7 + f * 24) % 24;
export const NIGHT_F = (21 - 7) / 24;
export const isNight = (f) => f >= NIGHT_F;
/** Moments de la journée (le sommeil, c'est quand Mimo dort). */
export function phaseOf(f, asleep) { const h = hourOf(f); if (asleep) return { id: 'sommeil', name: 'Sommeil', icon: 'moon' }; if (h >= 7 && h < 11) return { id: 'matin', name: 'Matin', icon: 'sun' }; if (h >= 11 && h < 18) return { id: 'jour', name: 'Journée', icon: 'sun' }; if (h >= 18 && h < 21) return { id: 'soir', name: 'Soirée', icon: 'sunset' }; return { id: 'nuit', name: 'Nuit', icon: 'moon' }; }

/** Mini-jeux : une mascotte en mousse à l'image de Mimo (inanimée, élastique). Gratuits, jouables à toute heure. */
export const GAMES = {
  punch: { name: 'Punching-ball', icon: 'glove', desc: 'Frappe la mascotte en mousse : combos et contres.', dur: 20, k: 2.6 },
  basket: { name: 'Basket', icon: 'hoop', desc: 'Attrape la mascotte et lance-la dans le panier.', dur: 40, k: 2.4 },
  baseball: { name: 'Baseball', icon: 'bat', desc: 'La machine lance, tu frappes : distance et rebonds.', pitches: 3, k: 1.3 },
  bowling: { name: 'Bowling', icon: 'pins', desc: 'Fais rouler la mascotte sur les quilles.', frames: 3, k: 3 },
  flipper: { name: 'Flipper', icon: 'flipper', desc: 'Garde la mascotte en jeu, touche les bumpers.', balls: 3, k: 1.6 },
};
export const gamePts = (id, score) => Math.min(300, Math.round(GAMES[id].k * Math.sqrt(Math.max(0, score))));

/** États de Mimo (du plus récent au plus avancé). */
export function stageOf(m) {
  const missing = ['earL', 'earR', 'armL', 'armR', 'key'].filter((p) => m.parts?.[p] === false).length;
  if (m.foam < 1) return { id: 'fragmente', name: 'Fragmenté' };
  if (missing) return { id: 'demonte', name: 'Détérioré' };
  if (m.flat + m.squeeze > 0.3 || (m.dents?.length || 0) >= 3) return { id: 'deforme', name: 'Déformé' };
  if (m.wear > 0.3) return { id: 'use', name: 'Usé' };
  return m.recycled ? { id: 'recycle', name: 'Résidu de matériaux' } : { id: 'neuf', name: 'Neuf' };
}
