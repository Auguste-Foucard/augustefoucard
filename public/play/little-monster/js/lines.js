// Dialogues contextuels. Chaque contexte a une liste par niveau de corruption (1..5) :
// si un niveau n'a pas de liste, on reprend celle du niveau inférieur.
import { pick } from './util.js';

export const LINES = {
  idle: {
    1: ['On joue ensemble ?', 'J\'aime bien ta tête.', 'Tu sens bon le biscuit.', 'Hihi.', 'Tu crois que les nuages ont des pattes ?', 'Je t\'aime bien, tu sais.', 'Regarde, je sais tourner sur moi-même !', 'Ma queue me suit partout.', 'C\'est quoi ton plat préféré ?', 'J\'ai faim de câlins.', 'Mmmh…', 'Coucou !'],
    2: ['Tu as entendu ce bruit ?', 'Pourquoi tout change autour de moi ?', 'J\'ai fait un drôle de rêve.', 'Tu restes encore un peu ?', 'Le mur me regarde, je crois.', 'Est-ce que je suis toujours mignon ?', 'Je n\'aime pas trop le noir.', 'Tu m\'aimes toujours ?'],
    3: ['Est-ce que tout redeviendra comme avant ?', 'J\'ai froid à l\'intérieur.', 'Je ne sais plus jouer.', 'Pourquoi tu me fais ça ?', 'Ma voix ne ressemble plus à ma voix.', 'Les jouets ne me parlent plus.', 'Il pleut dans ma tête.', 'Je suis encore moi ?'],
    4: ['Tu sens ça ? Ça grandit.', 'Je n\'ai plus peur du noir. Le noir a peur de moi.', 'Les ombres disent que tu es gentil. C\'est vrai ?', 'Je t\'entends respirer.', 'Encore. Fais-le encore.', 'J\'ai faim. Pas de biscuits.', 'Hi. Hi. Hi.', 'Tu ne partiras jamais, hein ?'],
    5: ['Je te vois.', 'On joue ? On joue ? On joue ?', 'TU ES REVENU.', 'Il n\'y a plus de chambre. Il n\'y a que nous.', 'Je me souviens de tout.', 'C\'est toi qui m\'as fait comme ça.', 'Merci.', 'Ne cligne pas des yeux.'],
  },
  returned: {
    1: ['Tu es revenu !', 'Te voilà ! Je t\'ai attendu !', 'Ouiii ! Tu es là !'],
    3: ['Tu es revenu… ?', 'Je croyais que tu étais parti pour toujours.'],
    5: ['Tu reviens toujours.', 'Je savais que tu reviendrais.'],
  },
  pet: {
    1: ['Hihihi ! Ça chatouille !', 'Encore !', 'Mmmh, c\'est doux…', 'Prrrr…', 'Je fonds…', 'Juste derrière l\'oreille, oui…'],
    2: ['Merci… j\'en avais besoin.', 'Ne t\'arrête pas.', 'Ta main est chaude.'],
    3: ['…merci.', 'Ça fait du bien et ça fait mal.', 'Tu es encore gentil, des fois.'],
    4: ['Ta main tremble.', 'Plus fort.', 'Je sens ton pouls.'],
    5: ['Ta main est à moi.', 'Doux. Doux. Doux.'],
  },
  petFlinch: { 1: ['Ah !', 'Tu m\'as fait peur…'], 3: ['Ne me touche pas !', 'Non… pas encore…'], 4: ['Ne me touche pas.'], 5: ['…'] },
  petEnough: { 1: ['Hihi, j\'ai assez de câlins pour aujourd\'hui !', 'Je suis tout ébouriffé !'], 3: ['Ça suffit, merci.'], 5: ['Assez.'] },
  boop: {
    1: ['Bip !', 'Hé ! Mon nez !', 'Hihi !', 'Encore une fois !', 'Pouic !'],
    2: ['Oh !', 'Doucement…'],
    3: ['Aïe…', 'Arrête…'],
    4: ['Ne fais pas ça.', 'Tu veux jouer ? Moi aussi.'],
    5: ['Bip.', 'Je ne sens plus rien.'],
  },
  feed: {
    1: ['Miam miam !', 'C\'est trop bon !', 'Nom nom nom !', 'Encore un peu ?', 'Le meilleur goûter du monde !'],
    2: ['Merci… ça a un drôle de goût, non ?', 'Miam.'],
    3: ['Je n\'ai pas très faim.', 'Ça n\'a plus de goût.'],
    4: ['Ce n\'est pas ce que je veux manger.', 'Mmh. Croquant.'],
    5: ['Plus. Plus. Plus.'],
  },
  full: { 1: ['Je suis plein comme un ballon !', 'Plus de place dans mon ventre !'], 3: ['Je ne peux plus.'], 5: ['Non.'] },
  play: {
    1: ['Lance-la encore !', 'Je l\'ai eue !', 'Youpi !', 'Encore ! Encore !', 'Je suis le plus rapide !'],
    2: ['On joue, oui.', 'Attrapée !'],
    3: ['…je l\'ai.', 'Je n\'arrive plus à rire.'],
    4: ['Je pourrais attraper n\'importe quoi.', 'Elle a essayé de fuir.'],
    5: ['ATTRAPÉE.', 'On joue pour toujours.'],
  },
  tired: { 1: ['Trop fatigué… dodo ?', 'Mes pattes sont en coton…'], 3: ['Je n\'ai plus de forces.'], 5: ['Je ne dors plus. Je ne joue plus.'] },
  sleep: { 1: ['Bonne nuit…', 'Tu restes jusqu\'à ce que je dorme ?', 'Raconte-moi une histoire…'], 2: ['Laisse la lumière allumée…'], 3: ['J\'ai peur de rêver.'], 4: ['Je ne rêve plus. Je me souviens.'], 5: ['Je ne dors jamais vraiment.'] },
  wake: { 1: ['J\'ai rêvé de toi !', 'Bien dormi !', 'Bonjouuur !'], 3: ['J\'ai fait un cauchemar.'], 4: ['J\'ai rêvé que j\'étais toi.'], 5: ['Je t\'ai regardé dormir.'] },
  wokeUp: { 1: ['Hein ? Quoi ?', 'Tu m\'as réveillé…'], 3: ['Laisse-moi dormir…'], 5: ['Je ne dormais pas.'] },
  gift: {
    1: ['C\'est pour moi ?! Merci merci merci !', 'Je vais le garder pour toujours !', 'Tu es le meilleur !'],
    2: ['Merci… je le mets à côté de mon lit.', 'Un cadeau ? Pour moi ?'],
    3: ['Pourquoi tu me fais des cadeaux maintenant ?', 'Merci… je crois.'],
    4: ['Tu veux te faire pardonner ?', 'Je le garderai. Comme le reste.'],
    5: ['Je n\'ai plus besoin de rien.'],
  },
  reassure: {
    1: ['Tu es là. Tout va bien.', 'Ton câlin fait fondre la peur.', 'Je me sens tout léger.'],
    2: ['Merci… j\'avais peur.', 'Reste comme ça, encore un peu.', 'Promets-moi que ça va aller.'],
    3: ['Tu me le promets ?', 'Je veux te croire.', 'Ça va un peu mieux…'],
    4: ['Les mots ne marchent plus très bien.', 'Tu dis ça à chaque fois.'],
    5: ['Ça ne sert plus à rien.', 'Chut.'],
  },
  scared: {
    1: ['C\'était quoi, ça ?!', 'J\'ai peur…', 'Il y a quelque chose dans le coin !'],
    3: ['Ils sont là. Ils sont toujours là.', 'Ne laisse pas l\'ombre me prendre.'],
    4: ['Elles chantent pour moi.'],
    5: ['Il n\'y a plus rien à craindre. C\'est moi, maintenant.'],
  },
  hide: { 1: ['Je ne suis pas là !', 'Tu ne me vois pas…'], 3: ['Laisse-moi tranquille.', 'Je suis bien, caché.'], 5: ['Je suis partout.'] },
  approach: { 1: ['Coucou toi !', 'Tu viens me voir ?', 'Hihi, tu es là !'], 3: ['…tu restes ?'], 4: ['Plus près.'], 5: ['Plus près. Encore.'] },
  away: { 1: ['…'], 2: ['Pas trop près…'], 3: ['Reste où tu es.'], 5: ['Tu as peur de moi ?'] },
  anomaly: { 1: ['C\'était quoi ce truc brillant ?', 'Oh ! Ça a fait pschit !'], 2: ['Il y en a de plus en plus…'], 3: ['La chambre est malade.'], 4: ['Encore un. Mange-le.'], 5: ['Elles viennent de moi.'] },
  souvenir: { 1: ['Oh… c\'est à qui, ça ?', 'Ça sent l\'ancien.'], 3: ['Je connais cet objet…'], 5: ['Tu te souviens, maintenant ?'] },
  hungry: { 1: ['Mon ventre fait des bruits…', 'Il y a un goûter ?'], 3: ['J\'ai faim, je crois.'], 5: ['Faim.'] },
  sleepy: { 1: ['Je baille… bâââille…', 'J\'ai sommeil…'], 3: ['Je suis si fatigué.'] },
  late: { 1: ['Il commence à faire nuit…', 'C\'est bientôt l\'heure du dodo ?'], 3: ['La nuit revient. Elle revient toujours.'], 5: ['La nuit, c\'est à moi.'] },
  bye: {
    1: ['Bonne nuit ! À demain !', 'Tu reviens demain, hein ?', 'Je vais rêver de toi !'],
    2: ['Tu reviens demain ? Promis ?', 'Laisse une petite lumière…'],
    3: ['Ne me laisse pas seul avec eux.', 'Tu reviendras… ?'],
    4: ['À demain. Je ne dormirai pas.'],
    5: ['Je t\'attendrai. Je t\'attends toujours.'],
  },
  levelUp: {
    2: ['Il y a quelque chose qui a changé…', 'Je me sens bizarre.'],
    3: ['Pourquoi tout devient gris ?'],
    4: ['Ça fait mal… et puis plus rien.'],
    5: ['Ah. Voilà. Je suis réveillé.'],
  },
  purify: { 1: ['Oh, c\'est chaud et doré !', 'Je me sens plus léger !'], 3: ['La lumière… elle reste un peu.', 'Je me souviens de qui j\'étais.'], 5: ['Trop tard.'] },
  power: {
    potion: { 1: ['Je brille… c\'est joli ?', 'Ça pétille dans mon ventre !'], 3: ['Pourquoi je change de couleur ?'], 5: ['Encore une couleur.'] },
    murmure: { 1: ['Qui parle ? Qui a parlé ?', 'Il y a des petites voix…'], 3: ['Elles disent des choses sur toi.'], 5: ['Elles chantent avec moi.'] },
    alteration: { 1: ['Le mur a bougé !', 'La chambre est différente…'], 3: ['Ce n\'est plus ma chambre.'], 5: ['Ma chambre me ressemble enfin.'] },
    ombres: { 1: ['Il y a quelque chose dans le coin !', 'Fais-les partir !'], 3: ['Elles me regardent.'], 4: ['Elles sont gentilles avec moi.'], 5: ['Mes amies.'] },
    metamorphose: { 1: ['Qu\'est-ce qui m\'arrive ?!', 'Ça pousse ! Ça pousse !'], 3: ['Arrête… je ne veux pas…'], 4: ['C\'est beau, non ?'], 5: ['Encore.'] },
    distorsion: { 1: ['Tout tourne !', 'Il y a plein de moi !'], 3: ['Lequel est le vrai ?'], 5: ['Nous sommes nombreux.'] },
    eclipse: { 1: ['Il fait tout noir ! J\'ai peur !'], 3: ['Je ne vois plus tes yeux.'], 5: ['Enfin.'] },
    oubli: { 1: ['Hein ? Qui… qui es-tu ?', 'J\'ai oublié quelque chose…'], 3: ['Il y a des trous dans ma tête.'], 5: ['Je me souviens quand même.'] },
    inversion: { 1: ['Le plafond est en bas !', 'Waaah !'], 3: ['Je tombe vers le haut.'], 5: ['Le monde est enfin à l\'endroit.'] },
  },
};

/** Une réplique d'un contexte, sans répéter les dernières. */
const recent = [];
export function line(ctx, L, sub) {
  let pool = LINES[ctx]; if (sub) pool = pool?.[sub]; if (!pool) return null;
  let list = null; for (let l = L; l >= 1 && !list; l--) list = pool[l]; if (!list) for (let l = L; l <= 5 && !list; l++) list = pool[l];
  if (!list) return null;
  const fresh = list.filter((x) => !recent.includes(x)); const s = pick(fresh.length ? fresh : list);
  recent.push(s); if (recent.length > 14) recent.shift(); return s;
}

/** Répliques qui font appel à la mémoire de la créature (elle n'oublie pas). */
export function memoryLine(s, L) {
  const m = s.mem; const f = s.flags; const opts = [];
  if (f.forgot) opts.push('Je crois que j\'ai oublié quelque chose d\'important.', 'Tu étais déjà là, avant ?');
  else if (s.day > 1) opts.push(L < 3 ? 'Tu te souviens de notre premier jour ? Tu m\'as caressé la tête.' : 'Tu te souviens de notre premier jour ? Moi oui. J\'étais différent.');
  if (m.lastGift) opts.push(L < 3 ? `J'ai gardé ${m.lastGift} juste à côté de mon lit.` : `Je regarde ${m.lastGift} quand j'ai peur.`);
  if (f.stormHug) opts.push('L\'orage, c\'était moins effrayant avec toi.');
  if (f.stormAlone) opts.push('Pendant l\'orage, tu n\'es pas venu.');
  if (f.drawing) opts.push(L < 3 ? 'Mon dessin, c\'est nous deux pour toujours.' : 'Sur mon dessin, on souriait.');
  if (m.powers.potion) opts.push('Depuis la potion, j\'ai froid tout le temps.');
  if (m.powers.murmure) opts.push('Les voix ont commencé le jour où tu as fait ce geste.');
  if (s.features.length) opts.push(`Pourquoi j'ai ${featureWord(s.features[s.features.length - 1])} ? Je n'en avais pas avant.`);
  if (f.love) opts.push('Tu m\'as dit que tu tenais à moi. Je m\'en souviens tous les jours.');
  if (f.curious) opts.push('Tu voulais voir ce qui allait se passer. Alors ? C\'est intéressant ?');
  if (f.promise) opts.push('Tu as promis. Toujours, tu as dit.');
  if (f.silent) opts.push('L\'autre fois, tu n\'as rien répondu.');
  if (f.cake) opts.push('Le gâteau de la fête, c\'était le meilleur.');
  if (s.neglectTotal > 0) opts.push('L\'autre jour, tu n\'es presque pas venu.');
  if (m.plays > 12) opts.push('On a joué tellement de fois à la balle !');
  if (m.yesterdayPower) opts.push('Hier, tu m\'as fait quelque chose de bizarre.');
  if (m.yesterdayCare > 6) opts.push('Hier, c\'était une belle journée.');
  return opts.length ? pick(opts) : null;
}
const WORDS = { horns: 'des cornes', eye3: 'un œil en plus sur le front', wings: 'des ailes', tail: 'des épines sur la queue', fangs: 'des crocs', eyes: 'tous ces yeux' };
export const featureWord = (id) => WORDS[id] || 'ça';
