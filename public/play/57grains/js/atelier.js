/* Atelier : charte graphique + prévisualisation individuelle des assets, animations et sons. */
import { loadConfig, applyPalette, logoHTML } from './settings.js';
import { defs } from './art/kit.js';
import * as O from './art/objects.js';
import * as C from './art/characters.js';
import * as S from './art/scenes.js';
import { Dog } from './dog.js';
import { Fx } from './fx.js';
import { audio } from './audio.js';
import { onFrame, tween, ease } from './anim.js';

const cfg = loadConfig();
const pal = cfg.palette;
applyPalette(pal);
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute">${defs(pal)}</svg>`);
const root = document.getElementById('atelier');
window.addEventListener('pointerdown', () => audio.unlock(), { capture: true });
audio.ambienceWanted = false;

const svg = (vb, inner, w = 150, extra = '') => `<svg viewBox="${vb}" width="${w}" ${extra}>${inner}</svg>`;
const card = (title, desc, art, opts = {}) => `<div class="card ${opts.cls || ''}" ${opts.id ? `id="${opts.id}"` : ''}><div class="art">${art}</div><b>${title}</b><span>${desc}</span>${opts.ctl ? `<div class="ctl">${opts.ctl}</div>` : ''}</div>`;
const block = (title, intro, inner) => `<section class="block"><h2>${title}</h2><p>${intro}</p>${inner}</section>`;

/* ---------------- 1. Charte ---------------- */
const roles = {
  paper: 'Fond « papier du menu »',
  cream: 'Rehauts, intérieur des étiquettes',
  tint: 'Aplats clairs : verre, soucoupes',
  taupe: 'Logo, titres, textes',
  ink: 'Trait de toutes les illustrations',
  accent: 'Rouge tomette : touches rares',
  coffee: 'Grains, café, chocolat',
};
const charte = `
<div class="paper">
  <h3>Palette (extraite du menu 57 Grains)</h3>
  <div class="sw">${Object.entries(pal).map(([k, v]) => `<div><i style="background:${v}"></i><p><b>${v}</b>${roles[k] || k}</p></div>`).join('')}</div>
  <h3>Typographies</h3>
  <div class="type-specimen">
    <div><small>Titres — Outfit 800</small><span style="font:800 40px/1 var(--f-title);letter-spacing:-.035em">Chaque grain compte.</span></div>
    <div><small>Logo de démo</small><span style="font-size:64px">${logoHTML(cfg)}</span></div>
    <div><small>Textes — Inter Tight</small><span style="font:400 16px/1.35 var(--f-text)">Coffee Shop · Cantine de quartier · 57 rue du Mont Cenis, Paris 18</span></div>
    <div><small>Ticket — Courier Prime</small><span style="font:700 14px/1.3 var(--f-mono);letter-spacing:.06em">POUR VOUS · N° 057 — DÉMO</span></div>
  </div>
  <h3>Règles de dessin</h3>
  <ul class="rules">
    <li><b>Un seul trait :</b> 1,6 px pour les contours, 1,1 px pour les détails, quelle que soit l’échelle (non-scaling-stroke).</li>
    <li><b>Main levée :</b> les droites débordent légèrement aux angles et se courbent à peine, comme sur la devanture du menu.</li>
    <li><b>Aplats seulement :</b> pas de dégradé, pas d’ombre portée ; les ombres sont des aplats clairs (soucoupes, verre).</li>
    <li><b>Texture :</b> grain de papier fixe et discret ; trame de points façon impression pour les truffes, médailles, détails.</li>
    <li><b>Accent rare :</b> le rouge tomette est réservé aux objets précieux (grain rare, collier, pot, tampon).</li>
    <li><b>Proportions :</b> personnages à grosse tête (≈ 40 % de la hauteur), yeux en points, expressions par les paupières, les sourcils et la bouche.</li>
    <li><b>Formes bouclées :</b> fourrure, feuillages et nuages utilisent le même contour « bouclé » à arcs réguliers.</li>
  </ul>
  <h3>Règles d’animation</h3>
  <ul class="rules">
    <li><b>Anticipation :</b> chaque saut de Noisette commence par un écrasement (100 ms).</li>
    <li><b>Squash &amp; stretch :</b> sachet et chien s’écrasent à la réception, s’étirent en l’air (ressorts amortis).</li>
    <li><b>Follow-through :</b> oreilles et inclinaison du sachet suivent le mouvement avec retard.</li>
    <li><b>Slow in / slow out :</b> courbes sur mesure (inOutCubic, settle, outBack doux) ; aucune interpolation linéaire visible.</li>
    <li><b>Arcs :</b> sauts, trajectoires des grains de victoire et rebonds suivent des arcs.</li>
    <li><b>Désynchronisation :</b> chaque boucle d’ambiance a sa propre période (respiration, suspensions, plantes, barista).</li>
    <li><b>Image par image :</b> les particules vibrent à 12 i/s (line boil), les traits de l’intro se dessinent.</li>
    <li><b>Commandes d’abord :</b> la position du sachet est immédiate ; seuls les effets visuels sont souples.</li>
    <li><b>Accessibilité :</b> « réduire les animations » coupe l’ambiance, l’intro et les sauts ; le jeu reste identique.</li>
  </ul>
</div>`;

/* ---------------- 2. Illustrations ---------------- */
const sf = S.storefront();
const front = svg(S.FRONT_VB, Object.values(sf).join('') + `<svg x="141" y="167" width="72" height="84" viewBox="${C.DOG_VB}" overflow="visible">${C.dog('fdog0')}</svg>`, 520);
const W = 390;
const H = 760;
const it = S.interior(W, H, 590, 70);
const interior = svg(
  `0 0 ${W} ${H}`,
  `<rect width="${W}" height="${H}" class="fp"/><g opacity=".62">${it.wall}${it.shelf}${it.vine.svg}${it.pot}${it.backCounter}${it.rail}${it.lamps.map((l) => `<g transform="translate(${l.x} ${l.y})">${S.lamp(l.cord, l.w)}</g>`).join('')}<g transform="translate(${it.machine.x} ${it.machine.y}) scale(${it.machine.scale})">${S.espressoMachine()}</g><svg x="${it.barista.x}" y="${it.barista.y}" width="${it.barista.w}" height="${(it.barista.w * 92) / 80}" viewBox="${C.BARISTA_VB}" overflow="visible">${C.barista()}</svg></g>${it.counter}`,
  260,
);
const items = [
  ['Grain de café', 'Face fendue, trois tons de torréfaction, dos lisse pour la rotation.', svg('-20 -20 40 40', O.bean(1), 90)],
  ['Grain (dos)', 'Utilisé quand le grain se retourne en tombant.', svg('-20 -20 40 40', O.bean(2, null, true), 90)],
  ['Grain rare (+3)', 'Rouge tomette, reflet crème, scintille pendant sa chute.', svg('-20 -20 40 40', O.specialBean(), 90)],
  ['Sachet bonus (+5)', 'Petit sachet kraft qui tombe en se balançant.', svg('-20 -24 40 48', O.miniBag(), 90)],
  ['Cookie', 'Pépites de chocolat, bord irrégulier.', svg('-20 -20 40 40', O.cookie(15, pal), 110)],
  ['Brownie au tahini', 'Volutes de tahini crème sur le dessus.', svg('-20 -20 40 40', O.brownie(), 110)],
  ['Scone', 'Dessus bouclé, quelques raisins.', svg('-20 -20 40 40', O.scone(pal), 110)],
  ['Tasse à espresso', 'Calques : soucoupe, anse, corps, café (+ vapeur animée).', svg('-30 -52 60 62', O.espressoCup() + `<g transform="translate(0 -24)">${O.steam(24)}</g>`, 130, 'class="steam-demo"')],
  ['Cappuccino — rosetta', 'Latte art en perspective.', svg('-40 -50 80 60', O.cappuccino('rosetta', pal), 150)],
  ['Cappuccino — Noisette', 'Version rare (1 victoire sur 5).', svg('-40 -50 80 60', O.cappuccino('dog', pal), 150)],
  ['Cappuccino — cœur', 'Récompense « cappuccino ».', svg('-40 -50 80 60', O.cappuccino('heart', pal), 150)],
  ['Sachets d’étagère', 'Trois variantes avec valve et étiquette.', svg('-60 -48 120 52', `<g transform="translate(-36 0)">${O.shelfBag(26, 36, 'kp', 'kc', 1)}</g><g transform="translate(0 0)">${O.shelfBag(26, 32, 'kt', 'kp', 2)}</g><g transform="translate(36 0)">${O.shelfBag(28, 42, 'kp', 'ka', 3)}</g>`, 160)],
  ['Suspension', 'Dôme comme dans la vitrine du menu.', svg('-30 0 60 50', S.lamp(28, 40), 110)],
  ['Étoile', 'Feedback de réception (canvas : vibre à 12 i/s).', svg('-14 -14 28 28', O.star(11), 70)],
  ['Fleur', 'Feedback de combo.', svg('-12 -12 24 24', O.flower(9), 70)],
  ['Feuille', 'Feuillage des plantes, feuilles qui passent devant la vitrine.', svg('-2 -10 20 20', O.leaf(16, 'kp'), 80)],
  ['Bouquet', 'Sur le comptoir, dans la vitrine.', svg('-14 -26 28 30', O.bouquet(), 80)],
];
const illus = `<div class="grid">
  ${card('La devanture', 'Bandeau, double porte et imposte, panneau OPEN, grande vitrine aux deux suspensions, soubassement à panneaux, trottoir en perspective — d’après le dessin du menu.', front, { cls: 'full' })}
  ${card('L’intérieur (partie)', 'Calculé pour chaque taille d’écran : affiche « Menu », ardoise, étagère, plante, machine, barista, comptoir à panneaux.', interior, { cls: 'wide' })}
  ${card('Machine à espresso', 'Manomètres, tasses chauffées, porte-filtres, buse vapeur ; écoulement animé.', svg('-70 -112 140 120', S.espressoMachine(), 230, 'class="mach-demo"'), { cls: 'wide', ctl: '<button data-act="pour">Verser un café</button>' })}
  ${items.map(([a, b, c]) => card(a, b, c)).join('')}
</div>`;

/* ---------------- 3. Personnages ---------------- */
const chars = `<div class="grid">
  ${card('Noisette', 'Mascotte originale du prototype (non officielle). Calques : queue, corps, pattes, tête, oreilles, yeux (ouverts / rieurs / fermés), sourcils, truffe tramée, langue.', `<svg id="dogA" width="200" height="233" style="overflow:visible"></svg>`, {
    cls: 'wide',
    ctl: ['Regarder le joueur', 'Suivre un grain', 'Pencher la tête', 'Joie', 'Sauts', 'Remuer la queue', 'Dresser les oreilles', 'Surprise', 'Dormir', 'Réveil'].map((t, i) => `<button data-dog="${i}">${t}</button>`).join(''),
  })}
  ${card('Le barista', 'Bonnet, lunettes rondes, marinière et tablier ; le bras verse le lait en boucle.', `<svg viewBox="${C.BARISTA_VB}" width="130" style="overflow:visible" id="baristaA">${C.barista()}</svg>`)}
  ${card('Client·e qui lit', 'Silhouette discrète, tourne parfois la page.', svg('0 0 44 52', C.clientReader(), 100))}
  ${card('Cliente qui boit', 'Lève sa tasse de temps en temps.', `<svg viewBox="0 0 44 52" width="100" id="sipA">${C.clientSipper()}</svg>`)}
  ${card('Pigeon de Montmartre', 'Événement rare de l’accueil : traverse le trottoir en hochant la tête.', `<svg viewBox="0 0 44 34" width="150" id="pigA" style="overflow:visible">${C.pigeon()}</svg>`)}
</div>`;

/* ---------------- 4. Animations ---------------- */
const anims = `<div class="grid">
  ${card('Sachet du joueur', 'Fenêtre de remplissage, grains qui débordent à 92 %, fermeture et pastille à la victoire. Squash à chaque réception.', `<svg viewBox="${S.BAG_VB}" width="130" id="bagA" style="overflow:visible">${S.playerBag(pal)}</svg>`, {
    ctl: '<input type="range" min="0" max="100" value="40" id="bagFill" style="width:100%"><button data-bag="catch">Attraper</button><button data-bag="close">Fermer</button><button data-bag="open">Ouvrir</button>',
  })}
  ${card('Chute des grains', 'Rotation + retournement (le dos apparaît), apparition avec rebond d’échelle. Touchez pour une gerbe d’étoiles.', `<canvas id="fallA" width="260" height="200" style="width:260px;height:200px;cursor:pointer"></canvas>`, { cls: 'wide' })}
  ${card('Ticket & tampon', 'Le papier se déroule, le tampon s’écrase avec un léger tremblement.', `<div id="ticketA" style="width:100%;display:grid;place-items:center"></div>`, { cls: 'wide', ctl: '<button data-act="ticket">Rejouer</button>' })}
</div>`;

/* ---------------- 5. Sons ---------------- */
const sounds = [
  ['grain', 'Grain attrapé', () => audio.grain(0)],
  ['combo-run', 'Progression du combo', () => [0, 1, 2, 3, 4, 5, 6, 7].forEach((s, i) => setTimeout(() => audio.grain(s), i * 160))],
  ['special', 'Grain rare', () => audio.special(3)],
  ['bonus', 'Sachet bonus', () => audio.bonus()],
  ['paper', 'Papier du sachet', () => audio.paper(1)],
  ['cup', 'Tintement de tasse', () => audio.cup()],
  ['combo', 'Palier de combo (I–vi–IV–V)', () => [1, 2, 3, 4].forEach((l, i) => setTimeout(() => audio.combo(l), i * 650))],
  ['validate', 'Validation', () => audio.validate()],
  ['miss', 'Grain manqué', () => audio.miss()],
  ['tick', 'Tic-tac des 10 dernières secondes', () => [0, 1, 2, 3].forEach((i) => setTimeout(() => audio.tick(i % 2 === 0), i * 500))],
  ['victory', 'Mélodie de victoire', () => audio.victory()],
  ['soft', 'Encore quelques grains', () => audio.soft()],
  ['pour', 'Machine à espresso', () => audio.pour()],
  ['unroll', 'Ticket qui se déroule', () => audio.unroll()],
  ['stamp', 'Tampon', () => audio.stamp()],
  ['bell', 'Clochette de la porte', () => audio.bell()],
  ['yip', 'Noisette', () => audio.yip()],
  ['whoosh', 'Page qui tourne', () => audio.whoosh()],
  ['pop', 'Bouton', () => audio.pop()],
];
const soundBlock = `<div class="paper"><div class="actions" style="margin:0">${sounds.map(([k, t]) => `<button class="btn" data-snd="${k}">${t}</button>`).join('')}<button class="btn main" data-snd="amb">Ambiance de café : activer</button></div><p class="note">Tout est synthétisé en direct (Web Audio API) : aucun fichier audio. Sur iPhone, le son démarre au premier toucher et respecte le bouton silencieux.</p></div>`;

root.innerHTML =
  block('Charte graphique', 'Construite à partir du menu 57 Grains dessiné par Atelier Matin : un trait fin unique, des aplats, le papier, le logo typographique épais et arrondi.', charte) +
  block('Illustrations', 'Toutes dessinées en SVG avec le même kit (trait à main levée, contours bouclés, trame de points).', illus) +
  block('Personnages', 'Découpés en calques pour de vraies animations. Touchez les boutons pour tester chaque état.', chars) +
  block('Animations', 'Les mêmes modules que dans le jeu.', anims) +
  block('Sons', 'Identité sonore : papier, céramique, grains, bois, petits tintements, piano doux.', soundBlock);

/* ---------- interactions ---------- */
const dog = new Dog(document.getElementById('dogA'), { id: 'dogA' });
const dogActs = [
  () => dog.lookAtPlayer(),
  () => {
    let k = 0;
    const stop = onFrame((dt) => {
      k += dt;
      dog.look(Math.sin(k * 1.4), -0.6 + k * 0.4);
      if (k > 3) {
        stop();
        dog.lookAtPlayer();
      }
    });
  },
  () => dog.tilt(1.6, 15),
  () => dog.happy(2),
  () => dog.hop(3, 22),
  () => dog.wag(2),
  () => dog.perk(1.3),
  () => dog.surprise(),
  () => dog.sleep(),
  () => dog.wake(),
];
root.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.dog) dogActs[+b.dataset.dog]();
  if (b.dataset.snd) {
    if (b.dataset.snd === 'amb') {
      const on = !audio.amb;
      audio.setAmbience(on);
      b.textContent = `Ambiance de café : ${on ? 'couper' : 'activer'}`;
    } else sounds.find((s) => s[0] === b.dataset.snd)[2]();
  }
  if (b.dataset.act === 'pour') pour();
  if (b.dataset.act === 'ticket') ticket();
  if (b.dataset.bag) bagAct(b.dataset.bag);
});

// vapeur
const steamPaths = [...document.querySelectorAll('.steam-demo .steam path')];
// sachet
const bagSvg = document.getElementById('bagA');
const bp = (n) => bagSvg.querySelector(`[data-part="${n}"]`);
const bagRoot = bp('bagroot');
let squash = 0;
function setFill(v) {
  bp('fill').setAttribute('transform', `translate(0 ${(34 * (1 - v)).toFixed(1)})`);
  bp('heap').style.display = v >= 0.92 ? '' : 'none';
}
document.getElementById('bagFill').addEventListener('input', (e) => setFill(e.target.value / 100));
setFill(0.4);
function bagAct(a) {
  if (a === 'catch') {
    squash = 1;
    audio.grain(2);
  }
  if (a === 'close') {
    setFill(1);
    bp('heap').style.display = 'none';
    bp('closed').style.display = '';
    squash = 1.6;
    audio.paper(1);
  }
  if (a === 'open') {
    bp('closed').style.display = 'none';
    setFill(document.getElementById('bagFill').value / 100);
  }
}
// machine
const mach = document.querySelector('.mach-demo [data-part="pour"]');
function pour() {
  audio.pour();
  mach.setAttribute('opacity', 1);
  tween(1.2, (k) => mach.querySelectorAll('path').forEach((p) => p.setAttribute('stroke-dasharray', `${(24 * Math.min(1, k * 3)).toFixed(1)} 40`)), ease.linear).then(() => mach.setAttribute('opacity', 0));
}
// barista, cliente, pigeon
const arm = document.querySelector('#baristaA [data-part="arm"]');
const sip = document.querySelector('#sipA [data-part="sip"]');
const pig = document.getElementById('pigA');
// chute des grains
const fc = document.getElementById('fallA');
const fctx = fc.getContext('2d');
const fx = new Fx(document.createElement('canvas'), pal);
fx.resize(260, 200, Math.min(2, devicePixelRatio));
fc.width = 260 * Math.min(2, devicePixelRatio);
fc.height = 400;
import('./sprites.js').then(async ({ buildSprites }) => {
  const dpr = Math.min(2, devicePixelRatio);
  fc.width = 260 * dpr;
  fc.height = 200 * dpr;
  const spr = await buildSprites(pal, 1, dpr);
  const kinds = ['bean0', 'bean1', 'bean2', 'special', 'bonus', 'cookie', 'brownie', 'scone'];
  const drops = kinds.map((k, i) => ({ k, x: 20 + i * 31, y: -30 - Math.random() * 200, r: Math.random() * 6, vr: 2 + Math.random() * 2, f: Math.random() * 6, v: 60 + Math.random() * 40 }));
  fc.addEventListener('pointerdown', (e) => {
    const r = fc.getBoundingClientRect();
    fx.celebrate(e.clientX - r.left, e.clientY - r.top, 0.5, 14);
    audio.combo(1);
  });
  onFrame((dt) => {
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, fc.width, fc.height);
    for (const d of drops) {
      d.y += d.v * dt;
      d.r += d.vr * dt;
      d.f += (d.k.startsWith('bean') ? 4 : 0) * dt;
      if (d.y > 230) d.y = -30;
      const s = spr[d.k];
      const c = Math.cos(d.f);
      const img = d.k.startsWith('bean') && c < 0 ? spr['back' + (d.k === 'bean1' ? 1 : 0)] : s;
      const fxs = d.k.startsWith('bean') ? 0.5 + 0.5 * Math.abs(c) : 1;
      fctx.setTransform(Math.cos(d.r) * fxs * dpr, Math.sin(d.r) * fxs * dpr, -Math.sin(d.r) * dpr, Math.cos(d.r) * dpr, d.x * dpr, d.y * dpr);
      fctx.drawImage(img.img, -img.w / 2, -img.h / 2, img.w, img.h);
    }
    fx.update(dt);
    fx.draw();
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.drawImage(fx.c, 0, 0);
  });
});
// ticket
function ticket() {
  const host = document.getElementById('ticketA');
  host.innerHTML = `<div style="position:relative;width:300px"><div class="tk" style="overflow:hidden;border:1.5px solid var(--ink);background:var(--cream);border-radius:3px;padding:14px 16px;font:400 13px/1.3 var(--f-mono);color:var(--ink);clip-path:inset(0 0 100% 0)"><span style="display:inline-block;border:1.2px solid var(--ink);border-radius:50%;padding:3px 10px;font:700 10px/1 var(--f-mono);letter-spacing:.12em">POUR VOUS</span><div style="font:800 22px/1 var(--f-title);color:var(--taupe);margin:8px 0 2px">${cfg.reward.title}</div>${cfg.reward.text}<div style="margin-top:8px;font-size:10px;color:var(--accent);font-weight:700">${cfg.reward.disclaimer}</div></div><div class="st" style="position:absolute;right:10px;top:6px;width:76px;height:76px;opacity:0;color:var(--accent)"><svg viewBox="-50 -50 100 100"><circle r="45" fill="none" stroke="currentColor" stroke-width="3"/><circle r="40" fill="none" stroke="currentColor" stroke-width="1"/><text y="5" text-anchor="middle" style="font:800 15px var(--f-title);fill:currentColor" transform="rotate(-8)">VALIDÉ</text></svg></div></div>`;
  const tk = host.querySelector('.tk');
  const st = host.querySelector('.st');
  audio.unroll();
  tween(0.75, (k) => (tk.style.clipPath = `inset(0 0 ${((1 - k) * 100).toFixed(1)}% 0)`), ease.outCubic)
    .then(() => tween(0.2, (k) => {
      st.style.opacity = 0.92 * Math.min(1, k * 2);
      st.style.transform = `scale(${2.3 - 1.3 * k}) rotate(${-22 + 12 * k}deg)`;
    }, ease.inCubic))
    .then(() => {
      audio.stamp();
      return tween(0.3, (k) => (host.style.transform = `translate(${Math.sin(k * 40) * 3 * (1 - k)}px,0)`), ease.linear);
    });
}
ticket();

// boucle d'ambiance des cartes
let T = 0;
onFrame((dt) => {
  T += dt;
  steamPaths.forEach((p, i) => {
    p.style.opacity = (0.5 + 0.5 * Math.sin(T * 2 + i * 2)).toFixed(2);
    p.setAttribute('transform', `translate(0 ${(-((T * 6 + i * 4) % 8)).toFixed(1)})`);
  });
  const c = T % 5;
  const a = c < 0.4 ? -4 * ease.inOutSine(c / 0.4) : c < 1.8 ? -4 + 22 * ease.outBack(Math.min(1, (c - 0.4) / 0.5)) : c < 2.4 ? 18 * (1 - ease.inOutSine((c - 1.8) / 0.6)) : 0;
  arm?.setAttribute('transform', `rotate(${a.toFixed(1)} 60 58)`);
  const s = T % 4;
  const sp = s < 0.6 ? ease.inOutSine(s / 0.6) : s < 2 ? 1 : s < 2.6 ? 1 - ease.inOutSine((s - 2) / 0.6) : 0;
  sip?.setAttribute('transform', `translate(${(-sp * 3).toFixed(2)} ${(-sp * 9).toFixed(2)}) rotate(${(-sp * 18).toFixed(1)} 35 26)`);
  const step = Math.sin(T * 9);
  pig.querySelector('[data-part="phead"]').setAttribute('transform', `translate(${(Math.max(0, step) * 2.6).toFixed(2)} 0)`);
  pig.querySelector('[data-part="legA"]').setAttribute('transform', `rotate(${(step * 14).toFixed(1)} 18 27)`);
  pig.querySelector('[data-part="legB"]').setAttribute('transform', `rotate(${(-step * 14).toFixed(1)} 23 27)`);
  squash *= Math.exp(-dt * 6);
  const sq = Math.sin(T * 30) * squash * 0.08;
  bagRoot.setAttribute('transform', `translate(0 0) scale(${(1 + sq).toFixed(3)} ${(1 - sq).toFixed(3)})`);
});
