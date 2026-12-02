// Les paroles de Mimo : courtes, gentilles, différentes selon son état et les jours qui passent.
// Il reste attachant à tous les stades : il plaisante sur ce qui lui arrive, il se souvient, il te parle.
import { stageOf } from './data.js';

const L = {
  beg: { any: ['Non… pas la machine !', 'S\'il te plaît, non !', 'J\'ai peur !', 'Arrête, arrête !', 'Pas encore…'], fragmente: ['Il ne me reste presque rien… non…'] },
  hurt: { any: ['Aïe… ça fait mal…', 'Pourquoi tu fais ça ?', 'Snif… je saigne…', 'J\'ai mal partout…', 'Je… je suis encore là.'], fragmente: ['Mon cœur fait encore tic-tac… à peine.'], demonte: ['Rends-moi mon morceau… s\'il te plaît.'] },
  hello: { any: ['Te revoilà !', 'Coucou, toi !', 'Je t\'attendais !'], fragmente: ['Coucou ! Tic-tac, c\'est moi.'], recycle: ['Coucou ! Tu as vu mes nouvelles couleurs ?'] },
  held: { any: ['Hihi !', 'On s\'envole ?', 'Tiens-moi bien !', 'Doucement…'], use: ['Mon tissu est tout doux maintenant.'], deforme: ['Je suis un peu de travers, hein ?'], demonte: ['Attention à mes rivets !'], fragmente: ['Je ne pèse presque plus rien !'] },
  thrown: { any: ['Wiii !', 'Youpi !', 'Je voleee !'] },
  landed: { any: ['Encore !', 'Ouf !', 'Atterrissage parfait !'], deforme: ['Je rebondis moins bien…', 'Plouf. Comme une crêpe.'], fragmente: ['Boing ! Je suis tout léger.'] },
  poke: { any: ['Ça chatouille !', 'Hihihi !', 'Encore !'], demonte: ['Hihi, là où il y avait mon oreille !'] },
  idle: { scared: ['Je ne veux plus aller près des machines.', 'Tu vas encore m\'y mettre ?', 'J\'entends encore le bruit des lames…'], any: ['La chambre est jolie aujourd\'hui.', 'Tu veux jouer ?', 'J\'aime bien quand tu es là.', 'Je compte les étoiles du mur.'],
    use: ['Mon tissu commence à boulocher.', 'Je suis un Mimo qui a vécu !'], deforme: ['Je suis tout aplati, mais toujours moi.', 'Tu me trouves carré ?'],
    demonte: ['Tu as vu mon oreille quelque part ?', 'Je suis plus léger… il me manque des morceaux.'], fragmente: ['On voit mes engrenages ! Ils tournent bien, non ?', 'Mon cœur fait tic-tac.'],
    recycle: ['Je suis fait de mille petits bouts.', 'Mousse recyclée : je suis tout neuf, en mieux !'] },
  newMachine: { any: ['Qu\'est-ce que c\'est… ça a l\'air méchant.', 'Non… pas une autre machine…', 'C\'est pour moi ? J\'ai peur.'] },
  sleep: { any: ['Bonne nuit…', 'Je vais faire dodo.', 'À demain…'] },
  woken: { any: ['Encore cinq minutes…', 'Hmm ? Il fait nuit…', 'Je dormais…'] },
  morning: { any: ['Bonjour ! Tu as bien dormi ?', 'J\'ai rêvé de toi.', 'J\'ai fait un nouveau dessin, regarde au mur !'],
    use: ['Mon tissu a vécu, mais j\'ai le moral.'], deforme: ['J\'ai dormi tout de travers. Hihi.'], demonte: ['J\'ai rêvé que j\'avais mes deux oreilles.'], fragmente: ['Tic-tac… bonjour ! Mon cœur a bien tourné cette nuit.'], recycle: ['Je me sens tout neuf, en mille couleurs.'] },
  phase_jour: { any: ['Il fait grand jour ! On fait quoi ?', 'Le soleil chauffe la chambre.', 'C\'est l\'heure de jouer !'], fragmente: ['Tic-tac, le soleil me réchauffe.'] },
  phase_soir: { any: ['Le ciel devient tout rose…', 'Je commence à bâiller.', 'Bientôt l\'heure du dodo.'] },
  afterGame: { any: ['Tu as joué avec ma mascotte ? Elle me ressemble !', 'Bravo ! J\'ai tout entendu d\'ici.', 'C\'était bien ? Raconte !'] },
  dayTitle: { any: ['Un nouveau jour avec Mimo', 'Il fait beau dans la chambre', 'Mimo est réveillé'] },
  stage_neuf: { any: ['Tout neuf !'] },
  stage_use: { any: ['Mon tissu s\'abîme… et il y a du rouge dessus.'] },
  stage_deforme: { any: ['Je ne suis plus tout rond… j\'ai mal.'] },
  stage_demonte: { any: ['Il me manque un morceau… ça saigne.'] },
  stage_fragmente: { any: ['Il ne reste que mon cœur… il bat encore.'] },
  stage_recycle: { any: ['Me voilà refait en matière recyclée !'] },
};
const last = {};
/** Une phrase pour la situation, différente de la précédente quand c'est possible. */
export function line(key, G) {
  const d = L[key]; if (!d) return ''; const st = stageOf(G.s.mimo).id; const pool = [...(d[st] || []), ...(d[st] ? d[st] : []), ...(d.any || [])]; if (d.scared && (G.s.mem.pain || 0) > 2) pool.push(...d.scared, ...d.scared);
  if (key === 'morning' && G.s.day >= 4 && Math.random() < 0.4) pool.push(`Jour ${G.s.day}. On en a vécu, des choses.`);
  const opts = pool.filter((t) => t !== last[key]); const t = (opts.length ? opts : pool)[(Math.random() * (opts.length || pool.length)) | 0]; last[key] = t; return t || '';
}
