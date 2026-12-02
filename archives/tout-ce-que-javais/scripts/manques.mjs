// Génère MANQUES.md : ce que le jeu affiche aujourd'hui pour chaque illustration qu'il utilise,
// et ce qu'il reste à produire, par ordre d'importance.
// Usage : node scripts/tcja/manques.mjs
import fs from 'node:fs';
const dir = 'public/play/tout-ce-que-javais';
const C = JSON.parse(fs.readFileSync(`${dir}/art/catalogue.json`, 'utf8'));
const PV = JSON.parse(fs.readFileSync(`${dir}/art/provisoires.json`, 'utf8'));
const by = Object.fromEntries(C.assets.map((a) => [a.id, a]));
const src = ['js/chapitres.js', 'js/scenes/s1-rencontre.js', 'js/scenes/s-eiffel.js', 'js/scenes/s-mains.js', 'js/main.js'].map((f) => fs.readFileSync(`${dir}/${f}`, 'utf8')).join('\n');
const used = new Set([...src.matchAll(/'([a-z0-9]+\.[a-z0-9.~-]+)'/g)].map((m) => m[1]).filter((id) => by[id] || PV[id]));
// variantes demandées par les scènes jouables
for (const [b, vs] of [['s01.elle.arret', ['tourne', 'sourire', 'cligne']], ['s01.elle.proche', ['regarde', 'rit', 'tendre', 'cligne']], ['s12.elle', ['tourne', 'sourire', 'cligne']], ['s03.main-elle', ['approche', 'retrait']]]) { used.add(b); vs.forEach((v) => used.add(b + '~' + v)); }
['s01.lui', 's01.lui-montre', 's01.avant', 's01.elle.marche', 's12.lui', 's12.lui-seul', 's12.plaque-froide', 's03.plaque', 's03.plaque-froide', 's03.main-lui', 's03.main-elle', 't00.titre', 't00.papier', 't00.polaroid'].forEach((i) => used.add(i));
const etat = (id) => {
  const a = by[id];
  if (a && a.pret) return ['ok', 'votre illustration'];
  if (a && a.secours && by[a.secours] && by[a.secours].pret) return ['secours', `remplacée par ${a.secours} (même cadrage)`];
  if (PV[id]) return ['prov', `provisoire : ${PV[id].note}`];
  return ['rien', 'la scène s’en passe'];
};
const scenesUsed = {};
for (const id of used) { if (!by[id]) continue; (scenesUsed[by[id].scene] ||= []).push(id); }
const L = ['# Ce qu’il manque — et ce que le jeu affiche en attendant', '',
  'Le jeu est jouable de bout en bout (8 chapitres). Aucune scène n’est vide : chaque illustration absente est remplacée par une image voisine (même cadrage) ou par une **image provisoire** tirée de vos planches et images d’ambiance. Ces provisoires sont d’un autre style ou d’un autre cadrage : elles sont à remplacer.', '',
  'Fichier généré par `node scripts/tcja/manques.mjs`.', ''];
const prov = [], sec = [], ok = [], none = [];
for (const id of [...used].filter((i) => by[i]).sort()) { const [k, txt] = etat(id); ({ ok, secours: sec, prov, rien: none })[k].push([id, txt]); }
const row = ([id, txt]) => `| \`${id}\` | ${C.scenes[by[id].scene]?.titre || ''} | ${txt} |`;
L.push(`## 1. Provisoires à remplacer en priorité (${prov.length})`, '', 'Ces images s’affichent aujourd’hui avec une vignette de planche ou une image d’ambiance : visages, style ou cadrage ne sont pas ceux du jeu final.', '', '| Illustration | Scène | Aujourd’hui |', '|---|---|---|', ...prov.map(row), '');
L.push(`## 2. Remplacées par une image du même cadrage (${sec.length})`, '', 'Le jeu affiche la version chaude ou la pose voisine, et fabrique l’ambiance (froid, nuit) par l’étalonnage. Les vraies versions peintes seront plus justes.', '', '| Illustration | Scène | Aujourd’hui |', '|---|---|---|', ...sec.map(row), '');
L.push(`## 3. Variantes et détails dont la scène se passe pour l’instant (${none.length})`, '', 'Expressions supplémentaires, clignements d’yeux : la scène reste sur l’expression de base.', '', '| Illustration | Scène | Aujourd’hui |', '|---|---|---|', ...none.map(row), '');
L.push(`## 4. Déjà fournies (${ok.length})`, '', ok.map(([id]) => '`' + id + '`').join(' · '), '');
const pvOnly = Object.entries(PV).filter(([k]) => !by[k] && used.has(k));
L.push(`## 5. Images provisoires sans équivalent au catalogue (${pvOnly.length})`, '', 'Gros plans de visages et de mains tirés des planches, utilisés en médaillon ou en case. Pour les remplacer, produire les calques et variantes des scènes correspondantes (s02, s05, s14, s15, s18, s20, s21…).', '', ...pvOnly.map(([k, v]) => `- \`${k}\` — ${v.note}`), '');
const rest = C.assets.filter((a) => !used.has(a.id) && !a.pret && a.type !== 'reference');
L.push(`## 6. Prévues au catalogue mais non utilisées par le scénario actuel (${rest.length})`, '', 'Le scénario a été resserré autour des images disponibles ; ces illustrations enrichiront les scènes quand elles arriveront (décors séparés, objets, versions froides…). Elles ne bloquent rien.', '', rest.map((a) => '`' + a.id + '`').join(' · '), '');
fs.writeFileSync(`${dir}/MANQUES.md`, L.join('\n'));
console.log({ fournies: ok.length, secours: sec.length, provisoires: prov.length, sans: none.length, horsScenario: rest.length });
