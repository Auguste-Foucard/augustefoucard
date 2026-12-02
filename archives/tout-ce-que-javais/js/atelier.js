// L'atelier : la liste exhaustive des illustrations, leur dépôt et le réglage de leurs repères.
import { loadCatalogue, local, Assets, sourceOf, draw } from './assets.js';
import { promptFor as promptForC } from './prompts.js';

const C = await loadCatalogue();
const T = C.toile;
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const toast = (msg) => { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); } t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200); };

// où voir chaque lieu dans le jeu
const PLAY = { s01: [['Rencontre', 0]], s03: [['Ch. 1', 1], ['Ch. 6', 3]], s12: [['Ch. 3', 2], ['Ch. 7', 4]], t00: [['Titre', 0]] };
const TYPES = { plaque: 'Plaque (décor)', calque: 'Calque', variante: 'Variante', sprite: 'Objet / sprite', ui: 'Interface', reference: 'Référence', photo: 'Photo de l’album', croquis: 'Croquis du carnet', masque: 'Masque' };

let localKeys = new Set(await local.keys());
const fileStatus = {};
const scenesOrder = ['intro', 'r00', 't00', ...Object.keys(C.scenes).filter((s) => s !== 'r00' && s !== 't00').sort()];
const assetsOf = (sid) => C.assets.filter((a) => a.scene === sid && (!$('#onlyP1').checked || a.priorite === 1));

function status(a) {
  if (localKeys.has('img:' + a.id)) return 'atelier';
  if (fileStatus[a.id] === true || a.pret) return 'fichier';
  if (C.provisoires && C.provisoires[a.id]) return 'provisoire';
  return 'manquante';
}
function stats() {
  const n = C.assets.length, done = C.assets.filter((a) => ['fichier', 'atelier'].includes(status(a))).length;
  const p1 = C.assets.filter((a) => a.priorite === 1), p1d = p1.filter((a) => ['fichier', 'atelier'].includes(status(a))).length;
  $('#stats').innerHTML = `<b>${done}</b> / ${n} illustrations prêtes<br>priorité 1 : <b>${p1d}</b> / ${p1.length}<br>${Object.keys(C.scenes).length} lieux · 8 chapitres`;
}

// ---------- navigation ----------
function nav() {
  const el = $('#nav'); el.innerHTML = '';
  const pick = $('#pick'); pick.innerHTML = '';
  const add = (sid, label, extra = '') => {
    const a = document.createElement('a'); a.href = '#' + sid; a.dataset.s = sid;
    a.innerHTML = `<span>${esc(label)}</span><small>${extra}</small>`; el.appendChild(a);
    const o = document.createElement('option'); o.value = sid; o.textContent = label + (extra ? ' — ' + extra : ''); pick.appendChild(o);
  };
  add('intro', 'Avant de commencer');
  const seen = new Set(['intro']);
  const head = (t) => { const d = document.createElement('div'); d.className = 'ch'; d.textContent = t; el.appendChild(d); };
  head('Références et interface');
  for (const s of ['r00', 't00']) { const k = assetsOf(s); add(s, C.scenes[s].titre, `${k.filter((a) => status(a) !== 'manquante').length}/${k.length}`); seen.add(s); }
  for (const ch of C.chapitres.filter((c) => c.id !== 'ch0')) {
    head(`Chapitre ${ch.id.slice(2)} — ${ch.titre}`);
    for (const s of ch.scenes) {
      if (seen.has(s)) { const a = document.createElement('a'); a.href = '#' + s; a.dataset.s = s; a.innerHTML = `<span style="opacity:.6">↺ ${esc(C.scenes[s].titre)}</span>`; el.appendChild(a); continue; }
      seen.add(s);
      const k = assetsOf(s);
      add(s, C.scenes[s].titre, `${k.filter((a) => status(a) !== 'manquante').length}/${k.length}`);
    }
  }
  pick.onchange = () => (location.hash = pick.value);
  mark();
}
function mark() { const s = location.hash.slice(1) || 'intro'; document.querySelectorAll('nav a').forEach((a) => a.classList.toggle('on', a.dataset.s === s)); $('#pick').value = s; }

// ---------- texte prêt pour ChatGPT : js/prompts.js ----------
const promptFor = (a) => promptForC(C, a);

// ---------- pages ----------
function intro() {
  const m = $('#main');
  m.innerHTML = `<h2>Avant de commencer</h2>
  <div class="block"><h3>La toile</h3><p>Toutes les images sont pensées pour une toile de <b>${T.w} × ${T.h}</b> pixels (3:2). ${esc(T.generation)}.</p><p>${esc(T.zoneSureTexte)}</p></div>
  <div class="block"><h3>Le procédé, pas à pas</h3><div class="intro">${C.procede.map((p) => `<p>${esc(p)}</p>`).join('')}</div></div>
  <div class="block"><h3>Les planches de référence (lot 01)</h3><p>À joindre à chaque demande : <b>r00.lui</b> et <b>r00.elle</b> pour les visages (référence principale), <b>r00.mains</b> pour les mains. Les planches d’expressions servent pour les émotions seulement.</p>
    <div class="refs">${C.assets.filter((x) => x.type === 'reference').map((x) => `<figure><a href="art/${x.fichier}.webp" target="_blank"><img loading="lazy" src="art/${x.fichier}.webp" alt=""></a><figcaption><b>${x.id}</b>${x.revue ? ' — ' + esc(x.revue) : ''}</figcaption></figure>`).join('')}</div></div>
  ${C.prochainLot ? `<div class="block"><h3>${esc(C.prochainLot.titre)}</h3><p>Dans cet ordre (la scène de la tour Eiffel d’abord : c’est le cœur de l’histoire, et le concept s12.photo-noel en est déjà très proche). La liste détaillée avec les textes est aussi dans <a href="LOT-02.md" target="_blank">LOT-02.md</a>.</p><ol class="lot">${C.prochainLot.ordre.map((id) => `<li><a href="#${C.byId[id].scene}">${id}</a> <span class="status ${status(C.byId[id])}">${status(C.byId[id]) === 'manquante' ? 'à produire' : 'prête'}</span></li>`).join('')}</ol></div>` : ''}
  <div class="block"><h3>Le style (à coller au début de chaque demande)</h3><pre class="prompt">${esc(C.style)}</pre><div class="actions"><button data-copy="style">Copier</button></div></div>
  <div class="block"><h3>Lui</h3><pre class="prompt">${esc(C.lui)}</pre><div class="actions"><button data-copy="lui">Copier</button></div></div>
  <div class="block"><h3>Elle</h3><pre class="prompt">${esc(C.elle)}</pre><div class="actions"><button data-copy="elle">Copier</button></div></div>
  <div class="block"><h3>Les chapitres</h3>${C.chapitres.map((c) => `<p><b>${c.id === 'ch0' ? 'Ouverture' : 'Chapitre ' + c.id.slice(2)} — ${esc(c.titre)}</b> (${esc(c.duree)}) : ${c.scenes.map((s) => `<a href="#${s}">${esc(C.scenes[s].titre)}</a>`).join(' · ')}</p>`).join('')}</div>`;
  m.querySelectorAll('[data-copy]').forEach((b) => (b.onclick = () => { navigator.clipboard.writeText(C[b.dataset.copy]); toast('Copié'); }));
}

async function checkFiles(list) {
  await Promise.all(list.map(async (a) => {
    if (fileStatus[a.id] !== undefined) return;
    for (const e of ['webp', 'png', 'jpg']) {
      try { const r = await fetch(`art/${a.fichier}.${e}`, { method: 'HEAD' }); if (r.ok) { fileStatus[a.id] = true; return; } } catch (er) {}
    }
    fileStatus[a.id] = false;
  }));
}

async function scenePage(sid) {
  const sc = C.scenes[sid], m = $('#main');
  const list = assetsOf(sid);
  await checkFiles(list);
  const play = (PLAY[sid] || []).map(([l, step]) => `<a href="index.html#step${step}" target="_blank">voir dans le jeu (${l})</a>`).join(' · ');
  m.innerHTML = `<div class="scene-head"><h2>${esc(sc.titre)} <span class="id">${sid}</span></h2>
    <p><span class="tag ${/jouable/.test(sc.statut) ? 'jouable' : ''}">${esc(sc.statut)}</span>${(sc.chapitres || []).map((c) => `<span class="tag">${c === 'ch0' ? 'ouverture' : 'chapitre ' + c.slice(2)}</span>`).join('')} ${play}</p>
    ${sc.lieu && sc.lieu !== '—' ? `<p><i>Lieu :</i> ${esc(sc.lieu)}</p>` : ''}
    <p><i>Intention :</i> ${esc(sc.intention)}</p>
    ${sc.mecanique && sc.mecanique !== '—' ? `<p><i>Interaction :</i> ${esc(sc.mecanique)}</p>` : ''}
    ${sc.musique && sc.musique !== '—' ? `<p><i>Musique :</i> ${esc(sc.musique)}</p>` : ''}
    ${(C.ambiances || []).some((x) => x.scene === sid) ? `<p><i>Images d’ambiance (référence seulement — jamais utilisées comme calques) :</i></p><div class="refs">${C.ambiances.filter((x) => x.scene === sid).map((x) => `<figure><a href="art/${x.fichier}.webp" target="_blank"><img loading="lazy" src="art/${x.fichier}.webp" alt=""></a><figcaption><b>${esc(x.id)}</b>${x.note ? ' — ' + esc(x.note) : ''}</figcaption></figure>`).join('')}</div>` : ''}</div>`;
  for (const a of list) m.appendChild(card(a));
  stats();
}

function card(a) {
  const el = document.createElement('section');
  el.className = 'card'; el.id = 'a-' + a.id;
  const st = status(a);
  const row = (k, v) => (v && v !== '—' ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '');
  const anchors = Object.keys(Object.assign({}, a.type === 'variante' ? (C.byId[a.base] || {}).ancres : {}, a.ancres));
  el.innerHTML = `<div>
      <h3><span class="id">${esc(a.id)}</span> <span class="status ${st}">${st === 'manquante' ? 'à produire' : st === 'atelier' ? 'image locale' : st === 'provisoire' ? 'provisoire en place — à produire' : 'fichier en place'}</span>
      ${a.priorite === 1 ? '<span class="tag p1">priorité 1</span>' : ''}${a.jeu ? '<span class="tag jouable">dans la démo</span>' : ''}</h3>
      <dl>
        ${row('Type', TYPES[a.type] || a.type)}
        ${row('Dimensions', a.taille.join(' × ') + ' px' + (a.zoomable ? ' — zoomable : fournir aussi en ×2 (6144 × 4096)' : ''))}
        ${row('Format', a.format)}
        ${row('Fichier', 'art/' + a.fichier + '.webp (ou .png)')}
        ${row('Cadrage', a.cadrage)}
        ${row('Personnages', a.personnages)}
        ${row('Expression, posture', a.expression)}
        ${row('Calques à séparer', a.calques)}
        ${row('Animations', a.animations)}
        ${row('Déclinaisons', a.declinaisons)}
        ${a.zone ? row('Place dans le cadre', `x ${a.zone[0]}, y ${a.zone[1]}, ${a.zone[2]} × ${a.zone[3]} px`) : ''}
        ${anchors.length ? row('Repères', anchors.join(', ') + ' (à placer sur l’image, à droite)') : ''}
        ${a.revue ? row('Revue', a.revue) : ''}
      </dl>
      <pre class="prompt">${esc(promptFor(a))}</pre>
      <div class="actions"><button class="copy">Copier le texte pour ChatGPT</button></div>
    </div>
    <div class="preview"><canvas width="900" height="600"></canvas>
      <label class="drop">Déposer l’image ici (ou toucher pour choisir)<input type="file" accept="image/*"></label>
      <div class="anchors">${anchors.length ? 'Placer un repère : ' + anchors.map((n) => `<button data-a="${n}">${n}</button>`).join('') : ''}</div>
      <div class="actions">${st === 'atelier' ? '<button class="dl">Télécharger sous le bon nom</button><button class="rm quiet">Retirer l’image locale</button>' : ''}</div>
    </div>`;
  $('.copy', el).onclick = () => { navigator.clipboard.writeText(promptFor(a)); toast('Texte copié — à coller dans ChatGPT'); };
  const drop = $('.drop', el), inp = $('input', drop);
  inp.onchange = () => inp.files[0] && put(a, inp.files[0]);
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); e.dataTransfer.files[0] && put(a, e.dataTransfer.files[0]); };
  const dl = $('.dl', el); if (dl) dl.onclick = async () => { const b = await local.get('img:' + a.id); const u = URL.createObjectURL(b); const l = document.createElement('a'); l.href = u; l.download = a.id + '.' + (b.type.split('/')[1] || 'png').replace('jpeg', 'jpg'); l.click(); };
  const rm = $('.rm', el); if (rm) rm.onclick = async () => { await local.del('img:' + a.id); localKeys.delete('img:' + a.id); refresh(); };
  // repères
  let active = null;
  el.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { active = active === b.dataset.a ? null : b.dataset.a; el.querySelectorAll('[data-a]').forEach((x) => x.classList.toggle('on', x.dataset.a === active)); toast(active ? `Cliquez (ou tracez un rectangle) sur l’image pour placer « ${active} »` : 'Repère désélectionné'); }));
  const cv = $('canvas', el);
  let start = null;
  const toWorld = (e) => { const r = cv.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * T.w), Math.round(((e.clientY - r.top) / r.height) * T.h)]; };
  cv.onpointerdown = (e) => { if (!active) return; start = toWorld(e); cv.setPointerCapture(e.pointerId); };
  cv.onpointerup = async (e) => {
    if (!active || !start) return;
    const end = toWorld(e);
    const holder = a.type === 'variante' && a.patch && !(a.ancres || {})[active] ? C.byId[a.base] : a;
    const old = (holder.ancres || {})[active];
    const rect = old && old.length === 4;
    const v = rect ? [Math.min(start[0], end[0]), Math.min(start[1], end[1]), Math.max(20, Math.abs(end[0] - start[0])), Math.max(20, Math.abs(end[1] - start[1]))] : end;
    if (rect && Math.abs(end[0] - start[0]) < 10) { v[0] = end[0] - old[2] / 2; v[1] = end[1] - old[3] / 2; v[2] = old[2]; v[3] = old[3]; }
    holder.ancres = Object.assign({}, holder.ancres, { [active]: v });
    const prev = (await local.get('ancres:' + holder.id)) || {};
    await local.set('ancres:' + holder.id, Object.assign(prev, { [active]: v }));
    start = null; render(a, cv); toast(`« ${active} » placé`);
  };
  render(a, cv);
  return el;
}

// aperçu : la plaque du lieu + l'illustration à sa place + ses repères
async function render(a, cv) {
  const g = cv.getContext('2d');
  const A = new Assets({ vs: 0.3, dpr: 1 });
  g.setTransform(cv.width / T.w, 0, 0, cv.height / T.h, 0, 0);
  g.fillStyle = '#d8cfc4'; g.fillRect(0, 0, T.w, T.h);
  const flat = (['reference', 'photo', 'croquis', 'ui', 'sprite'].includes(a.type) && !(a.zone)) || a.scene === 't00';
  if (flat) {
    const src = await sourceOf(a);
    if (src) { const k = Math.min(T.w / src.im.naturalWidth, T.h / src.im.naturalHeight); const w = src.im.naturalWidth * k, h = src.im.naturalHeight * k; g.drawImage(src.im, (T.w - w) / 2, (T.h - h) / 2, w, h); }
    else { g.fillStyle = '#4a3a44'; g.font = '90px Caveat'; g.textAlign = 'center'; g.fillText('à produire', T.w / 2, T.h / 2); }
    return;
  }
  const plaqueId = a.type === 'plaque' ? a.id : C.assets.find((x) => x.scene === a.scene && x.type === 'plaque')?.id;
  if (plaqueId) draw(g, await A.get(plaqueId));
  if (a.type === 'variante') {
    draw(g, await A.get(a.base));
    const v = await A.get(a.id); draw(g, v);
  } else if (a.type !== 'plaque') draw(g, await A.get(a.id));
  // zone sûre et repères
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.setLineDash([24, 18]); g.lineWidth = 6;
  g.strokeRect(...T.zoneSure); g.setLineDash([]);
  const anc = Object.assign({}, a.type === 'variante' ? (C.byId[a.base] || {}).ancres : {}, a.ancres);
  for (const [k, v] of Object.entries(anc)) {
    g.strokeStyle = '#c0394b'; g.fillStyle = '#c0394b'; g.lineWidth = 8;
    if (v.length === 4) g.strokeRect(v[0], v[1], v[2], v[3]); else { g.beginPath(); g.arc(v[0], v[1], 22, 0, 6.283); g.stroke(); }
    g.font = '64px Caveat'; g.textAlign = 'left'; g.fillText(k, v[0] + 28, v[1] - 14);
  }
}

async function put(a, file) {
  await local.set('img:' + a.id, file);
  localKeys.add('img:' + a.id);
  toast(`« ${a.id} » enregistrée — visible dans le jeu (ce navigateur)`);
  refresh();
}
function refresh() { nav(); route(); }

// plusieurs images d'un coup : le nom du fichier doit être l'identifiant (s01.elle.arret~sourire.png)
$('#many').onchange = async (e) => {
  let n = 0, miss = [];
  for (const f of e.target.files) {
    const id = f.name.replace(/\.(png|webp|jpe?g)$/i, '').replace('--', '~');
    if (C.byId[id]) { await local.set('img:' + id, f); localKeys.add('img:' + id); n++; } else miss.push(f.name);
  }
  toast(`${n} image(s) rangée(s)` + (miss.length ? ` — noms non reconnus : ${miss.join(', ')}` : ''));
  refresh();
};
$('#onlyP1').onchange = refresh;
$('#export').onclick = () => {
  const out = JSON.parse(JSON.stringify(C)); delete out.byId;
  const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
  const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = 'catalogue.json'; l.click();
  toast('À remplacer dans art/catalogue.json');
};
$('#clear').onclick = async () => {
  if (!confirm('Effacer toutes les images et tous les repères enregistrés dans ce navigateur ?')) return;
  for (const k of await local.keys()) await local.del(k);
  localKeys = new Set(); refresh();
};

function route() {
  const s = location.hash.slice(1) || 'intro';
  mark();
  if (s === 'intro' || !C.scenes[s]) intro(); else scenePage(s);
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
nav(); stats(); route();
window.__atelier = true;
