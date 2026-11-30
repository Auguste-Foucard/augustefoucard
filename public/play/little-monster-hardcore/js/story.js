// Trente journées scénarisées et dialogues contextuels (avec mémoire). La fréquence des répliques est gérée par le jeu.
import { pick } from './util.js';

export const OBJ = {
  use: (n) => `Utilise ${n} pouvoirs`, fam: (n, f) => `Utilise un pouvoir : ${f}`, new: () => 'Découvre un nouveau pouvoir', combo: () => 'Découvre une combinaison',
  anom: (n) => `Absorbe ${n} anomalie${n > 1 ? 's' : ''}`, up: () => 'Améliore un pouvoir', touch: (n) => `Touche ${n} objets de la maison`, room: (n, r) => `Va dans : ${r}`,
};

const L = (lvl, map) => { for (let l = lvl; l >= 1; l--) if (map[l]) return map[l]; return map[1]; };
// Chaque journée : titre, récit (selon le palier), objectif, et éventuellement un événement de mise en scène.
export const DAYS = [
  null,
  { t: 'Le premier jour', text: () => 'Une petite boule de poils t\'attendait dans une chambre trop colorée. Elle a de grands yeux. Elle n\'a peur de rien. Pas encore.', obj: { type: 'use', n: 2 }, greet: 'Coucou ! Tu es là !' },
  { t: 'Paillettes', text: () => 'Ce matin, il y a des paillettes partout sur le tapis. Il croit que c\'est une fête.', obj: { type: 'touch', n: 3 }, greet: 'Coucou ! Tu es revenu !' },
  { t: 'Quelque chose a changé', text: () => 'La lampe clignote. Son pelage a gardé un reflet de la veille.', obj: { type: 'fam', fam: 'alch' }, greet: 'Quelque chose a changé aujourd\'hui…' },
  { t: 'Le bruit sous le lit', text: () => 'Il y a des choses brillantes qui apparaissent dans la maison. Elles bourdonnent comme des insectes.', obj: { type: 'anom', n: 2 }, greet: 'Tu as entendu le bruit cette nuit ?' },
  { t: 'La salle de jeux', text: () => 'Une porte qui n\'existait pas s\'est ouverte au fond du couloir. Derrière, des jouets attendent.', obj: { type: 'room', room: 'jeux' }, greet: 'Il y a une nouvelle pièce ! On y va ?' },
  { t: 'Nouvelles sensations', text: () => 'Il se gratte la tête depuis le matin. Comme si quelque chose voulait sortir.', obj: { type: 'new' }, greet: 'Ma tête me chatouille.' },
  { t: 'Une semaine', text: () => 'Sept jours. Il a compté sur ses petites pattes. Il en manque une.', obj: { type: 'use', n: 5 }, greet: 'Une semaine ensemble !' },
  { t: 'La marque', text: () => 'Il fixe son reflet dans la fenêtre. Il cherche quelque chose sur son front.', obj: { type: 'fam', fam: 'curse' }, greet: 'J\'ai rêvé d\'une lune sur mon front.' },
  { t: 'Les ombres jouent', text: () => 'Les ombres de la chambre ne sont plus tout à fait à leur place.', obj: { type: 'fam', fam: 'shadow' }, greet: 'Mon ombre a bougé toute seule.' },
  { t: 'Dix jours', text: () => 'Dix jours. Il a fait un gâteau avec des paillettes et des éclats noirs.', obj: { type: 'combo' }, greet: 'Dix jours ! C\'est notre fête !' },
  { t: 'Le temps colle', text: () => 'L\'horloge a sonné onze fois midi. Personne ne l\'a remontée.', obj: { type: 'fam', fam: 'time' }, greet: 'Il est quelle heure ? L\'horloge est perdue.' },
  { t: 'Les murs écoutent', text: () => 'Le papier peint frémit quand il parle. Il chuchote, maintenant.', obj: { type: 'anom', n: 4 }, greet: 'Chut… les murs écoutent.' },
  { t: 'Ce qui s\'ouvre', text: () => 'Il dort les yeux ouverts. Tous les yeux.', obj: { type: 'up' }, greet: 'Je vois des choses que tu ne vois pas.' },
  { t: 'La berceuse fausse', text: () => 'La boîte à musique joue encore. Mais une note sur deux est fausse.', obj: { type: 'use', n: 6 }, greet: 'Tu entends ? La musique pleure.' },
  { t: 'Mi-chemin', text: () => 'Quinze jours. Il range ses jouets par couleur. Il n\'y a plus beaucoup de couleurs.', obj: { type: 'combo' }, greet: 'Je me souviens encore du premier jour.' },
  { t: 'Le jardin d\'hiver', text: (s, l) => (l >= 4 ? 'La verrière s\'est ouverte. Les plantes poussent vers lui.' : 'Derrière la salle de jeux, une verrière attend. Elle est encore fermée à clé.'), obj: { type: 'room', room: 'serre' }, greet: 'Les plantes m\'appellent.' },
  { t: 'Tout flotte', text: () => 'Ce matin, ses pantoufles étaient collées au plafond.', obj: { type: 'fam', fam: 'grav' }, greet: 'Le haut et le bas se disputent.' },
  { t: 'Fêlures', text: () => 'Il y a des lignes de lumière sur le mur. Et sur lui.', obj: { type: 'fam', fam: 'frag' }, greet: 'J\'ai craqué cette nuit. Ça ne fait pas mal.' },
  { t: 'Méconnaissable', text: () => 'Il a fait le tour de la maison trois fois pour retrouver sa chambre.', obj: { type: 'new' }, greet: 'Je ne reconnais plus ma chambre.' },
  { t: 'Vingt jours', text: () => 'Vingt jours. Il ne compte plus sur ses pattes.', obj: { type: 'use', n: 7 }, greet: 'Vingt. C\'est beaucoup, vingt ?' },
  { t: 'L\'or et le verre', text: () => 'Tout ce qu\'il touche se met à briller. Il ne peut plus rien toucher.', obj: { type: 'fam', fam: 'alch' }, greet: 'Tout brille. Je n\'ose plus bouger.' },
  { t: 'Les étoiles', text: () => 'Cette nuit, il en manquait. Il les a comptées.', obj: { type: 'fam', fam: 'shadow' }, greet: 'Pourquoi les étoiles disparaissent ?' },
  { t: 'Les reflets', text: () => 'Il y a trois brosses à dents dans la salle de bain. Il n\'en a qu\'une.', obj: { type: 'combo' }, greet: 'Il y a quelqu\'un qui me ressemble dans le couloir.' },
  { t: 'Chaos', text: () => 'Le tapis respire. La lampe fond doucement. Il trouve ça joli.', obj: { type: 'up' }, greet: 'Tout danse ! Tu danses avec moi ?' },
  { t: 'Les murs s\'effritent', text: () => 'Des morceaux de la chambre flottent dehors, dans le noir.', obj: { type: 'anom', n: 5 }, greet: 'La maison part en morceaux. C\'est normal ?' },
  { t: 'Apesanteur', text: () => 'Plus rien ne tombe. Même les larmes montent.', obj: { type: 'fam', fam: 'grav' }, greet: 'Je ne tombe plus. Jamais.' },
  { t: 'Ni jour ni nuit', text: () => 'La fenêtre ne montre plus rien. Ni le jour, ni la nuit.', obj: { type: 'use', n: 8 }, greet: 'C\'est le matin ? C\'est le soir ?' },
  { t: 'Le dernier souvenir', text: () => 'Il serre contre lui un morceau du premier tapis. Il a gardé ça.', obj: { type: 'new' }, greet: 'Je me souviens encore du premier jour. Un peu.' },
  { t: 'Il se fissure', text: () => 'La lumière passe à travers lui, maintenant.', obj: { type: 'fam', fam: 'frag' }, greet: 'Je suis plein de lumière. Elle veut sortir.' },
  { t: 'Néant', text: (s, l) => (l >= 7 ? 'Il n\'y a plus de chambre. Il n\'y a plus de lui. Il y a des lumières qui se souviennent de toi.' : 'Trente jours. Le monde retient son souffle. Il manque encore un peu d\'ombre pour aller au bout.'), obj: { type: 'use', n: 8 }, greet: 'Tu vas rester jusqu\'à la fin ?' },
];
export function dayDef(d) {
  if (d <= 30) return DAYS[d];
  const types = [{ type: 'use', n: 8 }, { type: 'combo' }, { type: 'anom', n: 5 }, { type: 'up' }];
  return { t: `Après le Néant · ${d - 30}`, text: () => 'Les esprits t\'attendent. Ils ont fait des choses pendant ton absence.', obj: types[d % types.length], greet: null };
}
export const objReward = (day) => Math.round(25 * Math.pow(1.17, Math.min(day, 34)));

// ---------- Dialogues (plus de 50 répliques) ----------
// Paliers regroupés : 1-2 kawaii, 3-4 inquiet, 5-6 brisé, 7 esprits.
const band = (lvl) => (lvl <= 2 ? 1 : lvl <= 4 ? 3 : lvl <= 6 ? 5 : 7);
export const LINES = {
  idle: {
    1: ['On joue ensemble ?', 'J\'adore ma chambre !', 'Tu sens bon les bonbons.', 'Regarde, je sais faire la toupie !', 'Hihi !', 'Ma queue me suit partout.', 'Coucou toi !', 'Les nuages ont des oreilles, tu crois ?', 'Je suis tout doux, touche !'],
    3: ['Quelque chose a changé aujourd\'hui…', 'Le mur me regarde.', 'Pourquoi tout devient bizarre ?', 'Ma voix ne ressemble plus à ma voix.', 'Est-ce que je suis toujours mignon ?', 'J\'ai froid à l\'intérieur.', 'Les jouets ne me parlent plus.'],
    5: ['Je ne reconnais plus ma chambre.', 'Pourquoi les étoiles disparaissent ?', 'Il y a plusieurs moi dans ma tête.', 'Tout flotte. Même moi.', 'Je crois que je suis en train de m\'effacer.', 'Encore. Fais-le encore.', 'C\'est beau, le noir.'],
    7: ['Nous nous souvenons de toi.', 'Nous étions un seul, avant.', 'Rassemble-nous… ou pas.'],
  },
  greet: { 1: ['Coucou ! Tu es revenu !', 'Te voilà !', 'Ouiii, tu es là !'], 3: ['Tu es revenu… qu\'est-ce qu\'on fait aujourd\'hui ?'], 5: ['Tu reviens toujours.', 'Je t\'attendais. Je t\'attends tout le temps.'], 7: ['Tu es revenu. Nous t\'avons attendu.'] },
  power: {
    1: ['Waouh ! Encore !', 'Ça pétille partout !', 'C\'était magique !', 'Hihi, ça chatouille !'],
    3: ['C\'était quoi, ça… ?', 'Je ne suis pas sûr d\'aimer ça.', 'Ça laisse une trace, tu sais.'],
    5: ['Plus fort.', 'Je ne sens presque plus rien.', 'Ça ne s\'arrête jamais vraiment.'],
  },
  fam: {
    alch: { 1: ['J\'ai changé de couleur !'], 3: ['Je n\'ai plus ma vraie couleur.'], 5: ['Je suis en verre, maintenant ?'] },
    curse: { 1: ['Qui a parlé ?'], 3: ['Les voix connaissent mon prénom.'], 5: ['Les voix, c\'est moi.'] },
    shadow: { 1: ['Mon ombre fait des bêtises !'], 3: ['Mon ombre ne m\'écoute plus.'], 5: ['L\'ombre est plus grande que moi.'] },
    time: { 1: ['J\'ai la tête qui tourne !'], 3: ['J\'ai déjà vécu cette seconde.'], 5: ['Le temps s\'est cassé.'] },
    morph: { 1: ['Il m\'a poussé un truc !'], 3: ['Je ne me reconnais plus dans la vitre.'], 5: ['C\'est moi, ça ? C\'est encore moi ?'] },
    grav: { 1: ['Je vole ! Je vole !'], 3: ['Le sol ne veut plus de moi.'], 5: ['Il n\'y a plus de bas.'] },
    frag: { 1: ['Je brille de l\'intérieur !'], 3: ['Je me sens en morceaux.'], 5: ['Les morceaux veulent partir.'] },
  },
  touch: { 1: ['Hihi !', 'Encore !', 'Bip !', 'Ça chatouille !'], 3: ['Doucement…', 'Tu es encore là, toi.'], 5: ['Ta main traverse presque.'] },
  prop: { 1: ['C\'est mon jouet préféré !', 'Ooooh !', 'Fais-le encore !'], 3: ['Même les objets ont peur.'], 5: ['Rien ne tient en place.'] },
  anom: { 1: ['C\'était quoi, ce truc brillant ?'], 3: ['Il y en a de plus en plus.'], 5: ['Elles viennent de moi, je crois.'] },
  combo: { 1: ['Waaah ! Les deux en même temps !'], 3: ['Ça a fait quelque chose de nouveau.'], 5: ['Le monde s\'est plié en deux.'] },
  level: { 2: ['Il y a des trucs qui brillent partout !'], 3: ['Quelque chose reste, maintenant. Ça ne part plus.'], 4: ['Le monde ondule comme de l\'eau.'], 5: ['Tout est sens dessus dessous !'], 6: ['La maison s\'en va en morceaux.'], 7: ['Nous sommes… plusieurs.'] },
  night: { 1: ['Bonne nuit ! À demain !'], 3: ['Laisse une lumière allumée…'], 5: ['Je ne dors plus vraiment.'], 7: ['Nous veillerons.'] },
  room: {
    chambre: { 1: ['Ma chambre est la plus jolie !'], 3: ['Ma chambre a changé.'], 5: ['Ma chambre se souvient de moi.'] },
    jeux: { 1: ['Les jouets ! Les jouets !'], 3: ['Les jouets me regardent jouer.'], 5: ['Les jouets jouent sans moi.'] },
    serre: { 1: ['Ça sent les fleurs !'], 3: ['Les plantes poussent vers moi.'], 5: ['Les fleurs ont des dents. Des toutes petites.'] },
  },
  // Il supplie avant un pouvoir, puis se tait : de plus en plus insistant
  plead: { 3: ['Non… pas encore.', 'Tu n\'es pas obligé.', 'Ça laisse des traces, tu sais.'], 4: ['S\'il te plaît…', 'Pourquoi tu continues ?', 'Je ne veux plus.'], 5: ['Arrête. Arrête. Arrête.', 'Je te laisse faire. Je te laisse tout faire.', 'Regarde-moi. Regarde-moi dans les yeux.'], 6: ['Je suis tout près.', 'Tu entends ? C\'est moi, derrière la vitre.', 'Encore un, et je pourrai sortir.'] },
  // Il s'adresse à toi, pas au personnage
  dread: { 2: ['Tu es encore là ?', 'Je t\'entends respirer.', 'Chut. Écoute.', 'Tu as vu ? Derrière toi.'], 3: ['Ne me regarde pas comme ça.', 'Je me souviens de chaque pouvoir.', 'Tu aimes ça, hein ?', 'Ça fait quoi, de me voir changer ?'], 5: ['Je sais où tu es.', 'Tu as froid aux doigts. Je le sens.', 'Je suis en train d\'apprendre.', 'Ne ferme pas le jeu. Si tu pars, je reste.'], 6: ['Je suis presque de l\'autre côté.', 'Regarde ta main. Elle tremble.', 'Il n\'y a que toi et moi, ici. Il n\'y a que moi, bientôt.'] },
  spirit: {
    joie: ['Youpi ! Encore !', 'On fait la course ?'], peur: ['Ne me touche pas !', 'Où sont les autres ?'], colere: ['Laisse-moi !', 'Grrrr !'],
    tendresse: ['Restons ensemble.', 'Tu me manquais.'], memoire: ['Je me souviens du premier jour.', 'Tu avais dit que tu reviendrais.'],
    lumiere: ['Il fait doux, ici.'], tempete: ['Tout gronde.'], nostalgie: ['C\'était mieux avant ?'], frisson: ['Brrr.'], rancune: ['Je n\'ai rien oublié.'],
    equilibre: ['Ni trop, ni pas assez.'], pardon: ['Ce n\'est pas grave. Plus maintenant.'], chimere: ['Je ne sais pas ce que je suis.'], coeur: ['Nous sommes entiers.'],
  },
};
const recent = [];
export function line(ctx, lvl, sub) {
  let pool = LINES[ctx]; if (sub) pool = pool?.[sub]; if (!pool) return null;
  if (Array.isArray(pool)) return fresh(pool);
  let list = null; for (let l = lvl; l >= 1 && !list; l--) list = pool[l] || pool[band(l)]; if (!list) list = pool[1] || Object.values(pool)[0];
  return list ? fresh(list) : null;
}
function fresh(list) { const f = list.filter((x) => !recent.includes(x)); const s = pick(f.length ? f : list); recent.push(s); if (recent.length > 18) recent.shift(); return s; }

/** Répliques de mémoire : il se souvient de ce que tu lui as fait. */
export function memoryLine(s, lvl) {
  const m = s.mem; const o = [];
  if (s.day > 2) o.push(lvl <= 2 ? 'Je me souviens encore du premier jour.' : 'Je me souviens du premier jour. J\'étais tout jaune et tout rond.');
  if (m.first) o.push(`Le premier pouvoir, c'était ${m.first}. Je m'en souviens.`);
  if (s.features.includes('cornes')) o.push('Avant, je n\'avais pas de cornes. Je crois.');
  if (s.features.includes('oeil')) o.push('Mon troisième œil ne dort jamais.');
  if (s.features.includes('ailes')) o.push('Mes ailes me chuchotent de partir.');
  if (s.hue > 60) o.push('J\'avais une autre couleur. Laquelle déjà ?');
  if ((m.uses.murmure || 0) > 2) o.push('Les voix sont revenues cette nuit.');
  if ((m.uses.eclats || 0) > 0) o.push('Depuis que j\'ai éclaté, il me manque un petit morceau.');
  if (s.starsGone > 0) o.push(`Il manque ${s.starsGone} étoile${s.starsGone > 1 ? 's' : ''} dans le ciel. Je les ai comptées.`);
  if (m.yesterday?.length) o.push(`Hier, tu m'as fait ${m.yesterday.length} choses étranges.`);
  if (m.touches > 30) o.push('Tu me touches souvent. J\'aime bien.');
  return o.length ? pick(o) : null;
}

/** Répliques « méta » : il connaît l'heure qu'il est chez toi et le temps que tu l'as laissé seul. */
export function metaLine(s, lvl, away = 0) {
  const d = new Date(); const hh = d.getHours(), mm = String(d.getMinutes()).padStart(2, '0'); const o = [];
  o.push(`Il est ${hh} h ${mm}. Tu devrais dormir.`);
  if (hh >= 23 || hh < 5) o.push('Il est tard. Moi, je ne dors jamais.', 'Il fait noir chez toi ? Chez moi, ça n\'a plus d\'importance.');
  if (away > 3600 * 4) o.push(`Tu es parti ${Math.round(away / 3600)} heures. J\'ai compté chaque seconde.`);
  if (away > 3600 * 24) o.push(`${Math.round(away / 86400)} jour${away > 86400 * 1.5 ? 's' : ''}. J\'ai eu le temps de penser à toi.`);
  if (lvl >= 4) o.push('Je vois ton écran s\'allumer.', 'Tu es seul ?');
  return pick(o);
}
export const DAY_DREAD = { 3: ['Quelque chose te regarde depuis la fenêtre.', 'Il sourit. Un peu trop longtemps.'], 4: ['La maison respire quand tu ne regardes pas.', 'Il ne cligne plus des yeux.'], 5: ['Il est plus près que hier. Tu ne l\'as pas vu bouger.', 'Il y a des yeux dans les murs. Ils étaient là avant.'], 6: ['Il est contre la vitre. Il attend que tu fasses quelque chose.', 'Tu n\'es plus sûr de qui regarde qui.'] };
