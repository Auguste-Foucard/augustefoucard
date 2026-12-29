/**
 * Fabrique src/shared/rivals.ts : les adversaires virtuels, toujours les mêmes d'une partie à l'autre.
 * Leurs cinq premiers résultats viennent de vrais matchs joués ici entre eux par le moteur du jeu ; ensuite, ce sont les matchs disputés en ligne.
 * Usage : node scripts/rivals.mjs, ou node scripts/rivals.mjs --balles pour ne redistribuer que les collections de balles.
 */
import { writeFileSync } from 'node:fs';
import { newMatch, pickCourses, playOut, ROUNDS } from '../src/shared/match.ts'; import { BALLS, BALL, botUp, diffOf, params, statsOf } from '../src/shared/data.ts'; import { AVATARS } from '../src/shared/progress.ts';
const NAMES = `Lulu33 Maxou Nina.B TheoPutt Juju_ KikiDu59 Samy Alixe Romano77 Zozo Manonnn Kev1 Pti_Loup LeaGolf Tiboo Mimi22 Nono Yaya Gus.M Clem_ Enzo06 Lilou Birdie31 Babou Jojo_la_frite Sasha Tom.Tom MaeL Chouquette Raph13 Ines_ Doudou44 Louison BigFred Elo.D Noa Mika_R Pauline85 Titouan Ziggy Cap_tain Lola.V Bastos Emy Nico_38 PuttPutt Charly Fanfan Aya Greg.L Vivi Loulou62 Oscar_ Sarah.K Timtim Hugo974 Meli Dams Kenza Roudoudou Alex_T Cocotte Milan Pat34 Zelie Yanis_ Biloute Agathe Rico Luna.S TontonJP Malo29 Eva_ Wassim Tartine Leon.C Naya Fredo Sunny Jade_M Arthur_ Pepito Lena75 Stan Coco_G Ilyes Mathou Vero Boogie Titi.P Anouk Max_Birdie Selma Gaby67 Leny Ophe Robin_ Kiki_Birdie Sofiane Mamie_Putt Neo Capucine Tao_ Bruno62 LiliRose Jeff.G Oceane Pablo_ Swann Dede Violette_ Nat.C Hippo Romy Fab_Gn Isa_Bel Karim.T Colette Tonio Emma_J Rayan Goldie Marius_ Pim Clara.S Bebert Maya77 Jules_ Tess Ludo_R Agathe.D Zak Plume_ Antho13 Lina_ Papi_Drive Ella.M Moussa Solene_ Vic Tim_Tam Anais.P Gaspard Kiwi_ Leo.V Suzie Flo_44 Mathis_ Nell Ben.J Cassou Ibou_ Margaux Jib Alba_ Steph.L Orso`.split(/\s+/);
let seed = 20261228; const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = (l) => l[Math.floor(rnd() * l.length)];
const only = process.argv.includes('--balles');
const order = [...NAMES]; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
const all = only ? structuredClone((await import('../src/shared/rivals.ts')).RIVALS) : order.map((name, i) => { const u = i / (order.length - 1), r = Math.round(800 + 1600 * u + (rnd() - 0.5) * 8), rare = Math.min(4, Math.floor(u * 3.6 + rnd() * 1.3)), av = AVATARS.slice(0, 4 + Math.round(u * (AVATARS.length - 4)));
  const profile = Math.floor(rnd() * 5), b = pick(BALLS.filter((b) => b.rar <= rare && b.rar >= Math.max(rare - 1, u > 0.8 ? 3 : 0) && b.id !== 'atlas')), up = botUp(r, profile), jig = (n) => Math.max(0, Math.min(20, n + (u > 0.04 ? Math.round((rnd() - 0.5) * 3) : 0)));
  return { id: 'v' + i, name, r, lvl: Math.max(1, Math.round(2 + 58 * u ** 1.15 + (rnd() - 0.5) * 7)), avatar: (pick(av), 'v' + i), // son portrait dans src/client/cast.ts
     ball: u < 0.05 ? 'atlas' : b.id, blvl: b.id === 'atlas' ? 1 : 1 + Math.round(4 * u * u * (0.7 + 0.3 * rnd())), profile, up: { pow: jig(up.pow), pre: jig(up.pre) }, rec: [] }; });
// Collections : du simple au prestigieux selon le classement, tous les modèles représentés, l'équipée toujours parmi les plus belles qu'il possède.
const uses = new Map(), worn = new Map(), rarest = (r) => { const t = [[900, 0.2], [1050, 0.8], [1200, 1.3], [1400, 2], [1600, 2.6], [1800, 3.1], [2000, 3.7], [2200, 4.3], [9999, 4.8]].find(([m]) => r < m)[1]; return Math.max(0, Math.min(5, Math.round(t + (rnd() - 0.5) * 1.4))); };
const draw = (rar, had, uses) => { const l = BALLS.filter((b) => b.rar === rar && b.id !== 'atlas' && !had.includes(b.id)), least = Math.min(...l.map((b) => uses.get(b.id) ?? 0)), b = pick(l.filter((b) => (uses.get(b.id) ?? 0) === least)); uses.set(b.id, least + 1); return b.id; };
all.forEach((q, i) => { delete q.trail; const u = i / (all.length - 1); if (i < 5) { q.ball = 'atlas'; q.balls = [draw(0, [], uses)]; q.blvl = 1; return; } const top = rarest(q.r); q.ball = draw(top, [], worn); q.blvl = Math.min(5, 1 + Math.round(4 * u * u * (0.7 + 0.3 * rnd()))); q.balls = []; const n = 2 + Math.round(u * 5); for (let k = 0; k < n; k++) q.balls.push(draw(Math.max(0, top - (k < 1 ? 0 : 1 + Math.floor(rnd() * 2))), [q.ball, ...q.balls], uses)); });
const play = (a, b) => { const slot = (q, team) => ({ uid: null, name: q.name, avatar: '', ball: q.ball, lvl: q.blvl, team, P: params(statsOf(q.up, q.ball, q.blvl), BALL.get(q.ball).special), powers: [], bot: { diff: diffOf(q.r), profile: q.profile, r: q.r } }), m = newMatch({ id: 'x', room: '', mode: 'duel', kind: 'friendly', std: false, bo: ROUNDS, mort: true, slots: [slot(a, 0), slot(b, 1)], courses: pickCourses(ROUNDS, null, rnd) }), g = playOut(m, rnd); while (!g.next().done); const [x, y] = m.wins; a.rec.unshift([m.winner === 0 ? 1 : 0, x, y]); b.rec.unshift([m.winner === 1 ? 1 : 0, y, x]); };
if (!only) for (let k = 0; k < 700 && all.some((q) => q.rec.length < 5); k++) { const need = all.filter((q) => q.rec.length < 5), a = pick(need), i = all.indexOf(a), near = all.filter((q, j) => q !== a && Math.abs(j - i) <= 7).sort((p, q) => p.rec.length - q.rec.length).slice(0, 5); play(a, pick(near)); }
for (const q of all) q.rec = q.rec.slice(0, 5);
writeFileSync(new URL('../src/shared/rivals.ts', import.meta.url), `/** Adversaires virtuels. Fichier produit par scripts/rivals.mjs : ne pas modifier à la main. */
import type { StatLevels } from './data.ts';
import type { Recent } from './match.ts';
export interface Rival { id: string; name: string; /** classement, donc niveau de jeu */ r: number; lvl: number; avatar: string; ball: string; /** niveau de sa balle */ blvl: number; /** le reste de sa collection */ balls: string[]; /** style de jeu */ profile: number; /** améliorations de Force et Précision, comme un joueur */ up: StatLevels; /** résultats de départ, le plus récent d'abord */ rec: Recent[] }
export const RIVALS: Rival[] = [
${all.map((q) => '  ' + JSON.stringify(q).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'").replace(/,(?=\w+: )/g, ', ')).join(',\n')},
];
export const RIVAL = new Map(RIVALS.map((r) => [r.id, r]));
`);
console.log(all.length, 'adversaires', new Set(NAMES).size, 'noms uniques');
