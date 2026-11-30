// Réactions courtes de la créature. Une liste par situation et par stade (1 → 6). Peu de mots :
// ce sont surtout ses yeux, son corps et ses silences qui parlent.
import { pick } from './util.js';

const L = {
  hello: [['Coucou !', 'Tu joues avec moi ?', 'Hihi ! Un ami !'], ['Ah… c\'est toi.', 'Bonjour…'], ['Tu es revenu.'], ['…coucou.'], ['t o i'], ['♡']],
  ask: [['Hé ! Joue avec moi !', 'Attrape-moi !'], ['On joue… doucement ?'], ['S\'il te plaît…'], ['Je suis là.'], ['…'], ['·']],
  thrown: [['Wiii !', 'Encore !', 'Je voleee !'], ['Aïe…', 'Doucement…'], ['Pourquoi ?', 'Ça craque…'], ['Mes morceaux…'], ['encore ?'], ['…']],
  poke: [['Hihi !', 'Boop !', 'Ça chatouille !'], ['Hé…'], ['Pas les yeux…'], ['…'], ['blop'], ['♪']],
  held: [['Haut !', 'Je vole !'], ['Pose-moi…'], ['Lâche-moi.'], ['…'], [''], ['']],
  catch: [['Rattrapé !', 'Merci !'], ['…merci ?'], ['…'], [''], [''], ['']],
  potion: [['Miam ?', 'C\'est quoi ?'], ['Ça pique…'], ['Encore une…'], ['…'], ['glou'], ['♪']],
};
export function line(key, stage) { const l = L[key]; if (!l) return ''; return pick(l[Math.min(l.length, stage) - 1] || ['']); }

export const STAGE_LINES = {
  2: 'Un de ses yeux a grandi. Il hésite avant de venir.',
  3: 'De la lumière passe à travers lui.',
  4: 'Ses morceaux flottent autour de lui. Il les rappelle.',
  5: 'Il devient tout mou. Ses yeux sont restés.',
  6: 'Une éponge tiède, des éclats qui tournent. Il te regarde toujours.',
};
