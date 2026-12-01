// Génère LOT-02.md : le prochain lot, scène par scène, selon le procédé « image maîtresse ».
// Usage : node scripts/tcja/lot_to_md.mjs
import fs from 'node:fs';
import { promptFor } from '../../public/play/tout-ce-que-javais/js/prompts.js';
const dir = 'public/play/tout-ce-que-javais';
const C = JSON.parse(fs.readFileSync(`${dir}/art/catalogue.json`, 'utf8'));
const by = Object.fromEntries(C.assets.map((a) => [a.id, a]));
const T = C.toile;
const pct = (z) => `de ${Math.round((Math.max(0, z[0]) / T.w) * 100)} à ${Math.round((Math.min(T.w, z[0] + z[2]) / T.w) * 100)} % de la largeur, de ${Math.round((Math.max(0, z[1]) / T.h) * 100)} à ${Math.round((Math.min(T.h, z[1] + z[3]) / T.h) * 100)} % de la hauteur`;
const L = [];
const p = (...s) => L.push(...s);
p(`# ${C.prochainLot.titre}`, '',
  'Ce lot rend la démonstration entièrement illustrée. Une scène à la fois, toujours dans le même ordre :', '',
  '1. **L’image maîtresse** : la scène complète (décor + personnages), générée en une fois. C’est la seule image où ChatGPT invente quelque chose ; tout le reste en découle, ce qui garantit que les personnages restent les mêmes et à la même place.',
  '2. **La plaque** : la même image, personnages retirés (retouche avec sélection).',
  '3. **Les calques** : les personnages détourés DANS l’image maîtresse (Photopea → Sélection › Sujet, ou remove.bg), exportés en PNG transparent plein cadre.',
  '4. **Les variantes** : retouches de l’image maîtresse avec sélection du visage seulement (les mains si indiqué). Livrées telles quelles, opaques : le jeu découpe le visage.',
  '5. **Agrandir** ×2 (Upscayl) les images opaques avant de détourer ; ×4 pour les personnages marqués « zoomable ».', '',
  'Joindre à CHAQUE demande : **r00.lui** et/ou **r00.elle** (visages), **r00.mains** pour les mains. Ne pas joindre r00.expressions-* comme référence de visage (autre style).', '',
  'Nommer chaque fichier par son identifiant (`s12.elle~sourire.png`), le déposer dans l’atelier, vérifier le cadrage et placer les repères.', '');
let n = 0;
for (const { scene, maitresses } of C.prochainLot.scenes) {
  const sc = C.scenes[scene];
  const ids = C.prochainLot.ordre.filter((id) => by[id].scene === scene);
  const plaques = ids.filter((id) => by[id].type === 'plaque');
  const inMaster = new Set(maitresses.flat());
  p(`## ${scene} — ${sc.titre}`, '', `*${sc.intention}*`, '');
  maitresses.forEach((m, k) => {
    const pl = by[plaques[0]] || {};
    const persos = m.map((id) => by[id]);
    const who = persos.map((a) => a.personnages).join(' ');
    const parts = ['STYLE — ' + C.style];
    if (/lui|main/i.test(who + m.join(' '))) parts.push(C.lui);
    if (/elle|main/i.test(who + m.join(' '))) parts.push(C.elle);
    parts.push(`IMAGE MAÎTRESSE de la scène « ${sc.titre} ».`);
    if (pl.cadrage) parts.push('Décor et cadrage : ' + pl.cadrage.replace(/ Laisser (libre|le tiers)[^.]*\./g, '') + (pl.prompt ? ' ' + pl.prompt.replace(/ Sans (personnages|mains)[^.]*\./g, '') : '').replace(/ Laisser (libre|le tiers)[^.]*\./g, ''));
    for (const a of persos) parts.push(`Personnage à sa place (${pct(a.zone)}) : ${a.prompt} Expression : ${a.expression}`);
    parts.push('Format paysage 1536 × 1024. Images jointes : ' + [/lui|main/i.test(who) ? 'r00.lui' : '', /elle|main/i.test(who) ? 'r00.elle' : '', m.some((id) => /main/.test(id)) ? 'r00.mains' : '', ...(C.ambiances || []).filter((x) => x.scene === scene && !/alternative|original/.test(x.id)).slice(0, 1).map((x) => x.id + ' (émotion seulement)')].filter(Boolean).join(', ') + '. Mêmes visages et même technique peinte que r00.lui et r00.elle ; suivre les planches pour les visages et les proportions, mais ses cheveux à elle restent parfaitement lisses même si une planche les montre ondulés. Aucun texte.');
    p(`### ${++n}. Image maîtresse ${scene}${maitresses.length > 1 ? ' (' + (k + 1) + ')' : ''} — à garder, elle n’entre pas dans le jeu`, '', '```text', parts.join('\n\n'), '```', '');
  });
  for (const id of ids) {
    const a = by[id];
    let how;
    if (a.type === 'plaque' && id === plaques[0]) how = 'Retoucher l’image maîtresse : sélectionner tous les personnages, consigne « retire les personnages et reconstitue le décor derrière eux, ne change rien d’autre ».';
    else if (a.type === 'plaque') how = `Retoucher \`${plaques[0]}\` (sans sélection, ou en sélectionnant le ciel et les lumières) : « garde exactement le même cadrage ; ${a.prompt} »`;
    else if (a.type === 'calque' && (inMaster.has(id) || /^Aucun/.test(a.personnages || ''))) how = /^Aucun/.test(a.personnages || '') ? 'Détourer cet élément du décor dans l’image maîtresse (agrandie). PNG transparent plein cadre.' : 'Détourer ce personnage dans l’image maîtresse (agrandie). PNG transparent plein cadre.';
    else if (a.type === 'calque') how = `Retoucher l’image maîtresse en sélectionnant ce personnage : « ${a.prompt} » — puis détourer. PNG transparent plein cadre.`;
    else if (a.type === 'variante' && a.patch) how = `Retoucher l’image d’où vient \`${a.base}\` (l’image maîtresse) en sélectionnant le visage seulement : « garde tout identique ; ${a.prompt.replace(/^Change seulement le visage : /, 'change seulement l’expression : ')} ». Livrer l’image entière, opaque.`;
    else how = `Retoucher l’image d’où vient \`${a.base}\` en sélectionnant la zone concernée : « ${a.prompt} » — puis détourer. PNG transparent plein cadre.`;
    p(`### ${++n}. \`${id}\`${a.pret ? ' — déjà fournie' : ''}`, '', how, '');
    const det = [];
    if (a.expression && a.expression !== '—' && a.type !== 'plaque') det.push(`Expression : ${a.expression}`);
    if (a.zoomable) det.push('Zoomable (vue dans le viseur) : agrandir ×4.');
    if (a.ancres) det.push(`Repères à placer dans l’atelier : ${Object.keys(a.ancres).join(', ')}.`);
    if (a.animations) det.push(`Dans le jeu : ${a.animations}`);
    det.forEach((d) => p(`- ${d}`));
    p('');
  }
}
fs.writeFileSync(`${dir}/LOT-02.md`, L.join('\n'));
console.log('LOT-02.md :', n, 'étapes');
