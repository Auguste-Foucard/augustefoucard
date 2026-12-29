// Rapport d'équilibrage, réparti sur les cœurs : node tests/pip/balance.mjs [parties par configuration]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import { DICE_IDS } from '../../public/play/pip/js/data/dice.js';

const full = { energy: 45, lives: 6, mastery: Object.fromEntries(DICE_IDS.map((d) => [d, 5])) };
const N = +process.argv[2] || 16;
const quick = process.argv.includes('rapide'); // seulement les sept premières lignes
const JOBS = [
  ['Débutant, départ + invité', { skill: 'debutant', guest: true }],
  ['Bon joueur, départ + invité', { guest: true }],
  ['Bon joueur, départ + invité + progression', { guest: true, meta: full }],
  ...['jardin', 'colonnes', 'eclair', 'spirale'].map((map) => [`Terrain ${map}, départ + invité`, { map, guest: true }]),
  ...DICE_IDS.slice(3).map((d) => [`Impact + Rafale + ${d}`, { deck: ['impact', 'rafale', d], meta: full }]),
  ...DICE_IDS.slice(3).map((d) => [`Impact + Givre + ${d}`, { deck: ['impact', 'givre', d], meta: full }]),
  ['5 dés : impact givre détonation arc venin', { deck: ['impact', 'givre', 'detonation', 'arc', 'venin'], meta: full }],
  ['4 dés : éclipse givre prisme résonance', { deck: ['eclipse', 'givre', 'prisme', 'resonance'], meta: full }],
  ['4 dés : gravité détonation arc éclipse', { deck: ['gravite', 'detonation', 'arc', 'eclipse'], meta: full }],
];
if (isMainThread) {
  const todo = (quick ? JOBS.slice(0, 7) : JOBS).map((_, i) => i), out = [];
  await Promise.all(Array.from({ length: Math.min(os.cpus().length, JOBS.length) }, () => new Promise((ok, ko) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { N } });
    const next = () => (todo.length ? w.postMessage(todo.shift()) : (w.terminate(), ok()));
    w.on('message', ([i, line]) => { out[i] = line; next(); }); w.on('error', ko); next();
  })));
  console.log(out.join('\n'));
} else {
  const { play } = await import('./bot.mjs');
  parentPort.on('message', (i) => {
    const [name, o] = JOBS[i], r = [];
    for (let k = 1; k <= workerData.N; k++) r.push(play({ ...o, seed: k * 31 }));
    const c = r.map((x) => x.cleared).sort((a, b) => a - b), n = c.length, q = (p) => c[Math.floor((n - 1) * p)];
    const share = {}; let tot = 0;
    for (const x of r) for (const d of x.g.dice) { share[d.family] = (share[d.family] || 0) + d.dealt; tot += d.dealt; }
    parentPort.postMessage([i, `${name.padEnd(42)} médiane ${q(0.5)} (${c[0]} · ${q(0.25)}–${q(0.75)} · ${c[n - 1]})  ch.1 ${Math.round((c.filter((x) => x >= 30).length / n) * 100)} %  ${(r.reduce((s, x) => s + x.seconds, 0) / n / 60).toFixed(1)} min  ${Object.entries(share).map(([k, v]) => k.slice(0, 4) + ' ' + Math.round((v / tot) * 100)).join(' ')}`]);
  });
}
