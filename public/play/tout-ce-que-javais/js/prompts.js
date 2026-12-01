// Le texte à coller dans ChatGPT pour une illustration du catalogue (utilisé par l'atelier et par LOT-02.md).
export function promptFor(C, a) {
  const sc = C.scenes[a.scene] || {};
  const who = (a.personnages || '') + ' ' + (a.prompt || '');
  const lui = /\blui\b|homme|leurs|les deux|couple/i.test(who), elle = /\belle\b|femme|leurs|les deux|couple/i.test(who);
  const mains = /main/i.test(a.id + ' ' + (a.personnages || ''));
  const parts = ['STYLE — ' + C.style];
  if (lui) parts.push(C.lui);
  if (elle) parts.push(C.elle);
  if (a.type === 'variante') {
    parts.push(`RETOUCHE de l’image « ${a.base} » (joindre cette image). Sélectionner uniquement ${a.patch ? 'le visage' : 'la zone concernée'} et ne rien changer d’autre : même cadrage, même lumière, même personne.`);
    parts.push('Changement demandé : ' + a.prompt);
  } else {
    parts.push(`IMAGE « ${a.id} » — ${sc.titre || ''}`);
    if (a.cadrage) parts.push('Cadrage : ' + a.cadrage);
    if (a.personnages && a.personnages !== 'Aucun.' && a.personnages !== '—') parts.push('Personnages : ' + a.personnages);
    if (a.expression && a.expression !== '—') parts.push('Expression et posture : ' + a.expression);
    parts.push('Description : ' + a.prompt);
  }
  const [w, h] = a.taille;
  const fmt = a.type === 'reference' || a.type === 'photo' ? 'Format paysage 1536 × 1024.' : w === h ? 'Format carré 1024 × 1024.' : w > h ? 'Format paysage 1536 × 1024.' : 'Format portrait 1024 × 1536.';
  parts.push(fmt + (/transparent/i.test(a.format || '') ? ' Fond transparent (PNG).' : ''));
  if (a.type !== 'reference') {
    const j = joindre(C, a, { lui, elle, mains });
    if (j.length) parts.push('Images jointes : ' + j.join(' ; ') + '. Mêmes visages, mêmes proportions et même technique peinte que r00.lui et r00.elle ; suivre les planches pour les visages et les proportions, mais ses cheveux à elle restent parfaitement lisses même si une planche les montre ondulés. Aucun texte, aucun logo.');
    else parts.push('Même technique peinte que les planches de référence. Aucun texte, aucun logo.');
  }
  return parts.join('\n\n');
}

// les images à joindre à la demande
export function joindre(C, a, f = {}) {
  const out = [];
  if (a.type === 'variante') out.push(`${a.base} (l’image à retoucher)`);
  if (f.lui) out.push('r00.lui (visage et silhouette de lui)');
  if (f.elle) out.push('r00.elle (visage et silhouette d’elle)');
  if (f.mains) out.push('r00.mains (les mains)');
  if (a.type === 'plaque' || a.type === 'calque') {
    const amb = (C.ambiances || []).filter((x) => x.scene === a.scene && !/alternative|original/.test(x.id));
    for (const x of amb.slice(0, 1)) out.push(`${x.id} (ambiance et émotion seulement, pas la composition ni les visages)`);
  }
  return out;
}
