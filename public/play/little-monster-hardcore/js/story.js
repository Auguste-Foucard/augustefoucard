// Ce que dit la créature. Une liste par situation et par stade (1 → 6) : elle t'adore, puis elle comprend.
import { pick } from './util.js';

const L = {
  hello: [['Coucou !', 'Tu joues avec moi ?', 'Hihi ! Un ami !'], ['Ah… c\'est toi.', 'Bonjour…'], ['Tu es revenu.', 'Encore toi…'], ['…'], ['t o i'], ['·']],
  ask: [['Hé ! Joue avec moi !', 'Attrape-moi !', 'Tu es là ?'], ['On joue… doucement ?'], ['S\'il te plaît…'], ['Je ne bouge plus.'], ['…'], ['']],
  thrown: [['Wiii !', 'Encore !', 'Trop bien !', 'Je voleee !'], ['Aïe…', 'Doucement…', 'Ça fait mal…'], ['Pourquoi ?', 'Arrête…', 'Ça craque…'], ['Mes oreilles…', 'Rends-les-moi…', 'Je ne sens plus mes pattes'], ['je… suis… là', 'encore ?', 'ami ?'], ['…', 'mmh', '· · ·']],
  poke: [['Hihi !', 'Boop !', 'Ça chatouille !'], ['Hé…', 'Pas les yeux…'], ['Ne me touche pas.'], ['…'], ['blop'], ['']],
  held: [['Haut !', 'Je vole !'], ['Pose-moi…'], ['Lâche-moi.'], ['…'], [''], ['']],
  fear: [['Oups !'], ['Non non non', 'Pas encore…'], ['Je t\'en prie…'], ['…'], [''], ['']],
  catch: [['Rattrapé !', 'Merci !'], ['…merci ?'], ['…'], [''], [''], ['']],
  potion: [['Miam ?', 'C\'est quoi ?'], ['Ça pique…'], ['Encore une…'], ['…'], ['glou'], ['']],
};
/** Une réplique pour la situation et le stade, ou '' (silence). */
export function line(key, stage) { const l = L[key]; if (!l) return ''; return pick(l[Math.min(l.length, stage) - 1] || ['']); }

export const STAGE_LINES = {
  2: 'Quelque chose a changé dans son regard.',
  3: 'Ça craque. De la lumière passe à travers.',
  4: 'Il se démonte. Les morceaux bougent encore.',
  5: 'Il n\'a plus de forme. Il a toujours ses yeux.',
  6: 'Il ne reste qu\'une éponge tiède. Elle respire.',
};
