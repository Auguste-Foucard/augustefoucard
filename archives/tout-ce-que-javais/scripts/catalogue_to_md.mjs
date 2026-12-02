// Génère ILLUSTRATIONS.md (la liste lisible) depuis art/catalogue.json.
// Usage : node scripts/tcja/catalogue_to_md.mjs
import fs from 'node:fs';
const dir = 'public/play/tout-ce-que-javais';
const C = JSON.parse(fs.readFileSync(`${dir}/art/catalogue.json`, 'utf8'));
const TYPES = { plaque: 'Plaque (décor)', calque: 'Calque', variante: 'Variante', sprite: 'Objet / sprite', ui: 'Interface', reference: 'Référence', photo: 'Photo de l’album', croquis: 'Croquis du carnet', masque: 'Masque' };
const L = [];
const p = (s = '') => L.push(s);
p('# Tout ce que j’avais — liste des illustrations'); p();
p('> Fichier généré depuis `art/catalogue.json` (la source de vérité, lue par le jeu). Pour la consulter confortablement, déposer des images et régler les repères : ouvrir `atelier.html`.'); p();
const n = C.assets.length;
const count = (f) => C.assets.filter(f).length;
p(`**${n} illustrations** · ${Object.keys(C.scenes).length} lieux · 8 chapitres · priorité 1 : ${count((a) => a.priorite === 1)} · déjà dans la démo jouable : ${count((a) => a.jeu)}`); p();
p('## La toile'); p();
p(`- Toutes les images : **${C.toile.w} × ${C.toile.h} px** (3:2). ${C.toile.generation}.`);
p(`- ${C.toile.zoneSureTexte}`);
p('- Formats : PNG en sortie de ChatGPT ; le script `scripts/tcja/prepare_art.py` produit les WebP du jeu.'); p();
p('## Le procédé'); p(); for (const s of C.procede) p(`- ${s}`); p();
p('## Le style (à coller au début de chaque demande)'); p(); p('> ' + C.style); p();
p('## Les personnages'); p(); p('> ' + C.lui); p(); p('> ' + C.elle); p();
p('## Les chapitres'); p();
for (const c of C.chapitres) p(`- **${c.id === 'ch0' ? 'Ouverture' : 'Chapitre ' + c.id.slice(2)} — ${c.titre}** (${c.duree}) : ${c.scenes.map((s) => C.scenes[s].titre + ' (' + s + ')').join(' · ')}`);
p();
const order = ['r00', 't00', ...Object.keys(C.scenes).filter((s) => !['r00', 't00'].includes(s)).sort()];
for (const sid of order) {
  const s = C.scenes[sid];
  p(`## ${sid} — ${s.titre}`); p();
  p(`*${s.statut}* · ${s.chapitres.length ? 'chapitres ' + s.chapitres.map((c) => c.slice(2)).join(', ') : ''}`); p();
  if (s.lieu && s.lieu !== '—') p(`**Lieu.** ${s.lieu}`), p();
  p(`**Intention.** ${s.intention}`); p();
  if (s.mecanique && s.mecanique !== '—') p(`**Interaction.** ${s.mecanique}`), p();
  if (s.musique && s.musique !== '—') p(`**Musique.** ${s.musique}`), p();
  for (const a of C.assets.filter((a) => a.scene === sid)) {
    p(`### \`${a.id}\` — ${TYPES[a.type] || a.type}${a.priorite === 1 ? ' · priorité 1' : ''}${a.jeu ? ' · dans la démo' : ''}`); p();
    const row = (k, v) => { if (v && v !== '—') p(`- **${k}** : ${v}`); };
    row('Dimensions', a.taille.join(' × ') + ' px' + (a.zoomable ? ' — zoomable (vu dans le viseur) : fournir aussi en ×2, 6144 × 4096' : ''));
    row('Format', a.format);
    row('Fichier', '`art/' + a.fichier + '.webp`');
    if (a.base) row('Base', '`' + a.base + '`');
    row('Cadrage', a.cadrage);
    row('Personnages', a.personnages);
    row('Expression et posture', a.expression);
    row('Calques à séparer', a.calques);
    row('Animations', a.animations);
    row('Déclinaisons', a.declinaisons);
    if (a.zone) row('Place dans le cadre', `x ${a.zone[0]}, y ${a.zone[1]}, ${a.zone[2]} × ${a.zone[3]} px`);
    const anc = a.ancres ? Object.entries(a.ancres).map(([k, v]) => `${k} (${v.join(', ')})`).join(' ; ') : '';
    row('Repères', anc);
    row('Description pour ChatGPT', a.prompt);
    p();
  }
}
fs.writeFileSync(`${dir}/ILLUSTRATIONS.md`, L.join('\n'));
console.log('ILLUSTRATIONS.md :', L.length, 'lignes');
