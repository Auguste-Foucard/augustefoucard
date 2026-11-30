// Données d'équilibrage : stades de la créature, niveaux, boutique, mini-jeux.
// Tout ce qui se règle (prix, seuils, gains) est ici.

/** Six stades persistants. `trauma` = choc cumulé nécessaire (chocs violents, potions, mini-jeux). */
export const STAGES = [
  { n: 1, id: 'innocence', name: 'Innocence', trauma: 0, desc: 'Adorable, lumineux, plein d\'énergie. Il t\'aime.' },
  { n: 2, id: 'alteration', name: 'Altération', trauma: 25, desc: 'Ses expressions changent. Un œil grossit. Il sursaute quand tu approches.' },
  { n: 3, id: 'fissuration', name: 'Fissuration', trauma: 120, desc: 'Des fissures lumineuses parcourent son pelage. Il se déforme.' },
  { n: 4, id: 'fragmentation', name: 'Fragmentation', trauma: 340, desc: 'Ses oreilles, sa queue et ses pattes se détachent. Tu peux les attraper.' },
  { n: 5, id: 'desintegration', name: 'Désintégration', trauma: 780, desc: 'Il perd sa forme. Une petite masse instable, avec ses yeux dedans.' },
  { n: 6, id: 'residu', name: 'Résidu', trauma: 1500, desc: 'Il ne reste qu\'une matière spongieuse. Elle bouge encore.' },
];
export function stageOf(tr) { let n = 1; for (const s of STAGES) if (tr >= s.trauma) n = s.n; return n; }
/** Avancement vers le stade suivant (0..1). */
export function stageProgress(tr) { const n = stageOf(tr); const a = STAGES[n - 1].trauma, b = STAGES[n] ? STAGES[n].trauma : a * 2; return Math.min(1, (tr - a) / (b - a)); }

/** Niveau du joueur : points gagnés au total (jamais dépensés). */
export const xpFor = (L) => Math.round(80 * Math.pow(Math.max(0, L - 1), 2.1));
export function levelOf(xp) { let L = 1; while (xpFor(L + 1) <= xp) L++; return L; }
export function levelProgress(xp) { const L = levelOf(xp); return (xp - xpFor(L)) / (xpFor(L + 1) - xpFor(L)); }

/** Boutique : une seule monnaie. Chaque achat ajoute une vraie possibilité de jeu.
 *  cat : jeu (mini-jeu), objet (posé dans la chambre depuis l'inventaire), potion (à glisser sur lui), amelio (permanent). */
export const SHOP = [
  { id: 'boxe', cat: 'jeu', name: 'Boxe', icon: 'glove', price: 60, lvl: 1, desc: 'Frappe-le du doigt. Enchaîne les coups, remplis la jauge, place un super coup.' },
  { id: 'baseball', cat: 'jeu', name: 'Baseball', icon: 'bat', price: 600, lvl: 4, desc: 'Il se roule en boule. Frappe au bon moment et envoie-le le plus loin possible.' },
  { id: 'basket', cat: 'jeu', name: 'Basketball', icon: 'hoop', price: 1600, lvl: 6, desc: 'Il devient une balle élastique. Vise le panier, enchaîne les paniers.' },
  { id: 'balle', cat: 'objet', name: 'Balle rebondissante', icon: 'ball', price: 30, lvl: 1, desc: 'Une balle qui rebondit partout. Il adore jouer avec. Au début.' },
  { id: 'cube', cat: 'objet', name: 'Cube en peluche', icon: 'box', price: 70, lvl: 2, desc: 'Lourd et mou. Parfait pour faire des chaînes de collisions.' },
  { id: 'trampoline', cat: 'objet', name: 'Trampoline', icon: 'spring', price: 180, lvl: 2, desc: 'Un ressort au sol : tout ce qui tombe dessus repart très haut.' },
  { id: 'ventilo', cat: 'objet', name: 'Ventilateur', icon: 'fan', price: 350, lvl: 3, desc: 'Un courant d\'air qui pousse tout sur le côté. Touche-le pour l\'allumer.' },
  { id: 'canon', cat: 'objet', name: 'Canon à confettis', icon: 'cannon', price: 700, lvl: 5, desc: 'Touche-le : il tire tout ce qui est devant lui à travers la pièce.' },
  { id: 'aimant', cat: 'objet', name: 'Aimant', icon: 'magnet', price: 1100, lvl: 6, desc: 'Attire la créature, ses morceaux et les objets.' },
  { id: 'gravite', cat: 'objet', name: 'Interrupteur de gravité', icon: 'invert', price: 2400, lvl: 8, desc: 'Touche-le : la gravité s\'inverse, puis revient. Tout s\'écrase au plafond.' },
  { id: 'p_rebond', cat: 'potion', name: 'Potion caoutchouc', icon: 'potion', color: '#7fd8ff', price: 40, lvl: 1, qty: 3, desc: 'Il devient super rebondissant pendant 20 secondes.' },
  { id: 'p_geant', cat: 'potion', name: 'Potion géante', icon: 'potion', color: '#ffb84d', price: 90, lvl: 2, qty: 3, desc: 'Il grossit énormément pendant 20 secondes. Ses chocs comptent double.' },
  { id: 'p_plume', cat: 'potion', name: 'Potion plume', icon: 'potion', color: '#c9f7d8', price: 120, lvl: 3, qty: 3, desc: 'Il flotte comme un ballon pendant 15 secondes.' },
  { id: 'p_fissure', cat: 'potion', name: 'Potion de fissure', icon: 'potion', color: '#ff3da8', price: 200, lvl: 3, qty: 2, desc: 'Ça le transforme plus vite. Beaucoup plus vite.' },
  { id: 'p_eclats', cat: 'potion', name: 'Potion d\'éclats', icon: 'potion', color: '#b48cff', price: 450, lvl: 5, qty: 2, desc: 'Il explose en morceaux… puis se reforme. Presque pareil.' },
  { id: 'gants', cat: 'amelio', name: 'Gants renforcés', icon: 'glove', price: 300, lvl: 3, desc: 'Boxe : chaque coup frappe 50 % plus fort.' },
  { id: 'main', cat: 'amelio', name: 'Main de géant', icon: 'hand', price: 400, lvl: 3, desc: 'Tes lancers sont plus puissants : tout vole plus vite et plus loin.' },
  { id: 'combo', cat: 'amelio', name: 'Combo infini', icon: 'merge', price: 900, lvl: 5, desc: 'Le multiplicateur de combo monte plus haut (×10 au lieu de ×5).' },
  { id: 'batte', cat: 'amelio', name: 'Batte dorée', icon: 'bat', price: 1400, lvl: 6, desc: 'Baseball : frappes 30 % plus puissantes, fenêtre de timing plus large.' },
  { id: 'panier', cat: 'amelio', name: 'Paniers spéciaux', icon: 'hoop', price: 2200, lvl: 7, desc: 'Basketball : panier doré ×3 et panier mobile ×2 apparaissent.' },
];
export const byId = (id) => SHOP.find((x) => x.id === id);
export const CATS = [{ id: 'jeu', name: 'Mini-jeux' }, { id: 'objet', name: 'Objets' }, { id: 'potion', name: 'Potions' }, { id: 'amelio', name: 'Améliorations' }];

/** Mini-jeux : réglages et conversion score → points. */
export const GAMES = {
  boxe: { name: 'Boxe', icon: 'glove', dur: 20, toPts: 0.05, trauma: 0.008 },
  baseball: { name: 'Baseball', icon: 'bat', pitches: 3, toPts: 0.06, trauma: 0.002 },
  basket: { name: 'Basketball', icon: 'hoop', dur: 45, toPts: 0.15, trauma: 0.01 },
};
