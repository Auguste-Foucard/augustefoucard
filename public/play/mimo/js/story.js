// Petites réactions de Mimo, selon son humeur (joueur, calme, prudent, craintif). Peu de mots :
// ce sont surtout ses yeux, ses oreilles et sa posture qui parlent.
import { pick } from './util.js';

const L = {
  hello: { joueur: ['Coucou !', 'Tu joues avec moi ?'], calme: ['Bonjour.', 'Ah, te voilà.'], prudent: ['…bonjour.'], craintif: ['…'] },
  ask: { joueur: ['Hé ! Joue avec moi !', 'Attrape-moi !'], calme: ['On fait quelque chose ?'], prudent: ['Doucement, d\'accord ?'], craintif: [''] },
  thrown: { joueur: ['Wiii !', 'Encore !', 'Je voleee !'], calme: ['Oh !', 'Hop !'], prudent: ['Aïe…', 'Doucement…'], craintif: ['Non…', 'Arrête…'] },
  poke: { joueur: ['Hihi !', 'Boop !'], calme: ['Hé hé.'], prudent: ['Hm ?'], craintif: [''] },
  held: { joueur: ['Haut !', 'Je vole !'], calme: ['Oh, on bouge.'], prudent: ['Pose-moi…'], craintif: ['Pose-moi, s\'il te plaît.'] },
};
export function line(key, mood) { const l = L[key]?.[mood]; return l ? pick(l) : ''; }
