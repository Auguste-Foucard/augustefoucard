// Les paroles de Mimo : courtes, gentilles, différentes selon son état et les jours qui passent.
// Il reste attachant à tous les stades : il plaisante sur ce qui lui arrive, il se souvient, il te parle.
import { stageOf } from './data.js';

const L = {
  hello: { any: ['Te revoilà !', 'Coucou, toi !', 'Je t\'attendais !'], fragmente: ['Coucou ! Tic-tac, c\'est moi.'], recycle: ['Coucou ! Tu as vu mes nouvelles couleurs ?'] },
  held: { any: ['Hihi !', 'On s\'envole ?', 'Tiens-moi bien !', 'Doucement…'], use: ['Mon tissu est tout doux maintenant.'], deforme: ['Je suis un peu de travers, hein ?'], demonte: ['Attention à mes rivets !'], fragmente: ['Je ne pèse presque plus rien !'] },
  thrown: { any: ['Wiii !', 'Youpi !', 'Je voleee !'] },
  landed: { any: ['Encore !', 'Ouf !', 'Atterrissage parfait !'], deforme: ['Je rebondis moins bien…', 'Plouf. Comme une crêpe.'], fragmente: ['Boing ! Je suis tout léger.'] },
  poke: { any: ['Ça chatouille !', 'Hihihi !', 'Encore !'], demonte: ['Hihi, là où il y avait mon oreille !'] },
  idle: { any: ['La chambre est jolie aujourd\'hui.', 'Tu veux jouer ?', 'J\'aime bien quand tu es là.', 'Je compte les étoiles du mur.'],
    use: ['Mon tissu commence à boulocher.', 'Je suis un Mimo qui a vécu !'], deforme: ['Je suis tout aplati, mais toujours moi.', 'Tu me trouves carré ?'],
    demonte: ['Tu as vu mon oreille quelque part ?', 'Je suis plus léger… il me manque des morceaux.'], fragmente: ['On voit mes engrenages ! Ils tournent bien, non ?', 'Mon cœur fait tic-tac.'],
    recycle: ['Je suis fait de mille petits bouts.', 'Mousse recyclée : je suis tout neuf, en mieux !'] },
  newMachine: { any: ['Oh ! Une nouvelle machine !', 'Ça a l\'air rigolo, ce truc.', 'C\'est pour moi ?'] },
  sleep: { any: ['Bonne nuit…', 'Je vais faire dodo.', 'À demain…'] },
  woken: { any: ['Encore cinq minutes…', 'Hmm ? Il fait nuit…', 'Je dormais…'] },
  morning: { any: ['Bonjour ! Tu as bien dormi ?', 'J\'ai rêvé de toi.', 'J\'ai fait un nouveau dessin, regarde au mur !'],
    use: ['Mon tissu a vécu, mais j\'ai le moral.'], deforme: ['J\'ai dormi tout de travers. Hihi.'], demonte: ['J\'ai rêvé que j\'avais mes deux oreilles.'], fragmente: ['Tic-tac… bonjour ! Mon cœur a bien tourné cette nuit.'], recycle: ['Je me sens tout neuf, en mille couleurs.'] },
  dayTitle: { any: ['Un nouveau jour avec Mimo', 'Il fait beau dans la chambre', 'Mimo est réveillé'] },
  stage_neuf: { any: ['Tout neuf !'] },
  stage_use: { any: ['Mon tissu est un peu usé. Ça me va bien, non ?'] },
  stage_deforme: { any: ['Je ne suis plus tout rond… mais je suis toujours moi !'] },
  stage_demonte: { any: ['Il me manque une pièce ! Tu me la gardes ?'] },
  stage_fragmente: { any: ['Il ne reste que mon cœur mécanique. Il fait toujours tic-tac.'] },
  stage_recycle: { any: ['Me voilà refait en matière recyclée !'] },
};
const last = {};
/** Une phrase pour la situation, différente de la précédente quand c'est possible. */
export function line(key, G) {
  const d = L[key]; if (!d) return ''; const st = stageOf(G.s.mimo).id; const pool = [...(d[st] || []), ...(d[st] ? d[st] : []), ...(d.any || [])];
  if (key === 'morning' && G.s.day >= 4 && Math.random() < 0.4) pool.push(`Jour ${G.s.day}. On en a vécu, des choses.`);
  const opts = pool.filter((t) => t !== last[key]); const t = (opts.length ? opts : pool)[(Math.random() * (opts.length || pool.length)) | 0]; last[key] = t; return t || '';
}
