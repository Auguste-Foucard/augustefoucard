// Les trois écrans hors partie : Jouer, Collection, Progression.
import { DICE, DICE_IDS } from '../data/dice.js';
import { MAPS } from '../data/maps.js';
import { MILESTONES, UPGRADES, MASTERY } from '../data/progression.js';
import { BALANCE as B } from '../data/balance.js';
import { Game } from '../engine/game.js';
import { save, persist, isUnlocked, mapUnlocked, deckSize, toggleDeck, swapDeck, buyUpgrade, buyMastery } from '../save.js';
import { $, $$, icon, die, hydrate, openSheet, closeSheet, shake, fr } from './dom.js';
import { play, unlockAudio } from '../audio.js';

let tab = 'jouer', launch = null;
export function initMenus(onLaunch) {
  launch = onLaunch;
  $('#tabs').innerHTML = [['jouer', 'die', 'Jouer'], ['collection', 'grid', 'Collection'], ['progression', 'steps', 'Progression']]
    .map(([id, ic, t]) => `<button data-tab="${id}">${icon(ic)}<span>${t}</span><b></b></button>`).join('');
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { play('tap'); showTab(b.dataset.tab); } });
  $('#menu').addEventListener('click', onClick);
}
export function showTab(id = tab) {
  tab = id;
  for (const b of $$('#tabs button')) b.setAttribute('aria-current', b.dataset.tab === id ? 'page' : 'false');
  for (const s of $$('#menu > section')) s.hidden = s.id !== id;
  render();
}
export const currentTab = () => tab;
const nextMilestone = () => MILESTONES.find((m) => m.wave > save.best);
const canAfford = () => Object.entries(UPGRADES).some(([id, u]) => (u.costs[save.upgrades[id]] ?? Infinity) <= save.crystals);

function render() {
  $('#tabs [data-tab=collection]').classList.toggle('dot', save.fresh.length > 0);
  $('#tabs [data-tab=progression]').classList.toggle('dot', canAfford());
  ({ jouer, collection, progression })[tab]();
}
const deckRow = () => {
  const slots = Array.from({ length: deckSize() }, (_, i) => save.deck[i]);
  return `<div class="deckrow">${slots.map((id, i) => (id ? `<button data-do="slot" data-arg="${i}" aria-label="Changer ${DICE[id].name}">${die(id, 1, 52)}</button>` : `<button class="empty" data-do="slot" data-arg="${i}" aria-label="Ajouter un dé">${icon('slot')}</button>`)).join('')}</div>`;
};
function jouer() {
  const maps = Object.keys(MAPS).filter(mapUnlocked), run = save.run;
  const next = nextMilestone();
  $('#jouer .panel').innerHTML = `
    <div class="record">${save.best ? `<span>Record <b>vague ${save.best}</b></span>` : '<span>Invoquez, placez, fusionnez.</span>'}${next && save.best ? `<span class="soft">Vague ${next.wave} : ${next.type === 'die' ? DICE[next.id].name : MAPS[next.id].name}</span>` : ''}</div>
    ${deckRow()}
    ${maps.length > 1 ? `<div class="seg" role="group" aria-label="Terrain">${maps.map((m) => `<button data-do="map" data-arg="${m}" aria-pressed="${save.map === m}">${MAPS[m].name}</button>`).join('')}</div>` : ''}
    ${run ? `<button class="big" data-do="resume">Reprendre à la vague ${run.wave + 1}</button><button class="link" data-do="new">Nouvelle partie</button>` : '<button class="big" data-do="play">Jouer</button>'}`;
  $('#jouer .snd').innerHTML = icon(save.sound ? 'sound' : 'mute');
  $('#jouer .snd').setAttribute('aria-label', save.sound ? 'Couper le son' : 'Activer le son');
  hydrate($('#jouer .panel'));
}
function collection() {
  $('#collection').innerHTML = `<h1>Collection</h1><div class="grid">${DICE_IDS.map((id) => {
    const open = isUnlocked(id), f = DICE[id];
    return `<button class="tile${open ? '' : ' locked'}${save.fresh.includes(id) ? ' new' : ''}" data-do="die" data-arg="${id}">${die(id, 1, 60, !open)}<b>${f.name}</b><small>${open ? (save.deck.includes(id) ? 'En jeu' : '') : `Vague ${f.unlock}`}</small></button>`;
  }).join('')}</div>`;
  hydrate($('#collection'));
}
function progression() {
  const next = nextMilestone();
  $('#progression').innerHTML = `<div class="head"><h1>Progression</h1><span class="gems">${icon('gem')}${fr(save.crystals)}</span></div>
    <div class="ups">${Object.entries(UPGRADES).map(([id, u]) => {
    const n = save.upgrades[id], cost = u.costs[n];
    return `<div class="up"><span class="em">${icon(id)}</span><div><b>${u.name}</b><small>${u.text}</small><span class="pipline">${u.costs.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}<em>${u.show(n)}</em></span></div>${cost === undefined ? `<span class="done">${icon('check')}</span>` : `<button data-do="buy" data-arg="${id}" class="${save.crystals >= cost ? 'ok' : ''}" aria-label="Acheter ${u.name}, ${cost} cristaux">${icon('gem')}${cost}</button>`}</div>`;
  }).join('')}</div>
    <h2>Records</h2>
    <p class="soft">Record actuel : vague ${save.best}.${next ? ` Encore ${next.wave - save.best} pour ${next.type === 'die' ? DICE[next.id].name : MAPS[next.id].name}.` : ' Tout est débloqué.'}</p>
    <ol class="road">${MILESTONES.map((m) => {
    const got = save.best >= m.wave, isDie = m.type === 'die';
    return `<li class="${got ? 'got' : ''}${m === next ? ' next' : ''}">${isDie ? die(m.id, 1, 40, !got) : `<span class="mapic">${icon('map')}</span>`}<div><b>${isDie ? DICE[m.id].name : MAPS[m.id].name}</b><small>${isDie ? DICE[m.id].role : 'Nouveau terrain'}</small></div><span class="at">${got ? icon('check') : `Vague ${m.wave}`}</span></li>`;
  }).join('')}</ol>`;
  hydrate($('#progression'));
}

function pickFor(index) {
  const cur = save.deck[index], open = DICE_IDS.filter(isUnlocked);
  const next = MILESTONES.find((m) => m.type === 'die' && m.wave > save.best);
  const none = !cur && next && open.every((id) => save.deck.includes(id));
  openSheet(`<h2>${cur ? 'Remplacer' : 'Ajouter'}</h2><p class="soft">Peu de familles : fusions plus fréquentes. Dès la quatrième famille sur le terrain, l’harmonie donne +${Math.round(B.harmony * 100)} % de dégâts par famille.</p>${none ? `<p>Tous vos dés sont déjà en jeu. Prochain dé : ${DICE[next.id].name}, à la vague ${next.wave}.</p>` : ''}
    <div class="grid small">${open.map((id) => `<button class="tile${id === cur ? ' sel' : ''}" data-act="pick" data-arg="${id}"${save.deck.includes(id) && !cur ? ' disabled' : ''}>${die(id, 1, 50)}<b>${DICE[id].name}</b><small>${id === cur ? 'Ici' : save.deck.includes(id) ? 'En jeu' : DICE[id].role}</small></button>`).join('')}</div>
    ${cur && save.deck.length > 3 ? '<button class="link" data-act="remove">Laisser cet emplacement vide</button>' : ''}`, {
    pick(id) { play('place'); if (cur) swapDeck(index, id); else toggleDeck(id); closeSheet(); render(); },
    remove() { toggleDeck(cur); play('tap'); closeSheet(); render(); },
  }, { close: render });
}

export function statRows(family, level, s, rate = 1) {
  const f = DICE[family], rows = [];
  if (f.dmg) rows.push([family === 'venin' ? 'Dégâts/s' : family === 'eclipse' ? 'Dégâts/s' : 'Dégâts', fr(family === 'eclipse' ? s.dmg / s.interval : s.dmg, s.dmg < 10 ? 1 : 0)]);
  if (f.kind !== 'support' && !['eclipse', 'orbite', 'gravite'].includes(family)) rows.push(['Tirs/s', fr(1 / s.interval, 1)]);
  if (family === 'gravite') rows.push(['Recharge', `${fr(s.interval, 1)} s`]);
  if (s.range) rows.push(['Portée', fr(s.range)]);
  rows.push([f.special.label, f.special.fmt(s.special)]);
  return rows;
}
function dieSheet(id, level = 1) {
  const f = DICE[id], open = isUnlocked(id), m = save.mastery[id] || 0, inDeck = save.deck.includes(id);
  const s = Game.baseStats(id, level, { mastery: m });
  const cost = MASTERY.cost(m);
  openSheet(`<div class="hero">${die(id, level, 96, !open)}<div><h2>${f.name}</h2><p>${f.role}</p></div></div>
    <p>${f.desc}</p>
    <div class="levels" role="group" aria-label="Niveau">${[1, 2, 3, 4, 5, 6].map((l) => `<button data-act="level" data-arg="${l}" aria-pressed="${l === level}">${l}</button>`).join('')}</div>
    <dl class="stats">${statRows(id, level, s).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <h3>Synergies</h3><ul class="syn">${f.synergies.map(([o, t]) => `<li>${die(o, 1, 30, !isUnlocked(o))}<span><b>${DICE[o].name}.</b> ${t}</span></li>`).join('')}</ul>
    ${open ? `<div class="up mast"><div><b>Maîtrise</b><small>+${MASTERY.bonus * 100} % d’efficacité par rang, pour toujours</small><span class="pipline">${Array.from({ length: MASTERY.max }, (_, i) => `<i class="${i < m ? 'on' : ''}"></i>`).join('')}</span></div>${m >= MASTERY.max ? `<span class="done">${icon('check')}</span>` : `<button data-act="master" class="${save.crystals >= cost ? 'ok' : ''}" aria-label="Améliorer la maîtrise, ${cost} cristaux">${icon('gem')}${cost}</button>`}</div>
    <button class="big" data-act="toggle"${inDeck && save.deck.length <= 3 ? ' disabled' : ''}>${inDeck ? (save.deck.length <= 3 ? 'Dans la composition' : 'Retirer de la composition') : save.deck.length < deckSize() ? 'Ajouter à la composition' : 'Mettre dans la composition'}</button>`
    : `<p class="need">${icon('lock')} Terminez la vague ${f.unlock} pour débloquer ce dé.</p>`}`, {
    level(l) { play('tap'); dieSheet(id, +l); },
    master(_, b) { if (buyMastery(id)) { play('upgrade'); dieSheet(id, level); } else { play('no'); shake(b); } },
    toggle() {
      if (!inDeck && save.deck.length >= deckSize()) return replaceWith(id);
      toggleDeck(id); play('place'); closeSheet(); render();
    },
  }, { close: render });
}
function replaceWith(id) {
  openSheet(`<div class="hero">${die(id, 1, 72)}<div><h2>${DICE[id].name}</h2><p>À la place de quel dé ?</p></div></div>
    <div class="deckrow">${save.deck.map((d, i) => `<button data-act="at" data-arg="${i}" aria-label="Remplacer ${DICE[d].name}">${die(d, 1, 56)}</button>`).join('')}</div>`, {
    at(i) { swapDeck(+i, id); play('place'); closeSheet(); render(); },
  }, { close: render });
}

function onClick(e) {
  const b = e.target.closest('[data-do]'); if (!b) return;
  const arg = b.dataset.arg;
  switch (b.dataset.do) {
    case 'play': launch(false); break;
    case 'resume': launch(true); break;
    case 'new':
      openSheet(`<h2>Abandonner la partie en cours ?</h2><p class="soft">Elle s’arrête à la vague ${save.run.cleared}. Vos cristaux sont comptés.</p><button class="big" data-act="yes">Nouvelle partie</button><button class="link" data-act="close">Garder la partie</button>`,
        { yes() { closeSheet(); launch(false); } }, { close() {} }); break;
    case 'slot': play('tap'); pickFor(+arg); break;
    case 'map': save.map = arg; persist(); play('tap'); render(); break;
    case 'die': play('tap'); save.fresh = save.fresh.filter((x) => x !== arg); persist(); dieSheet(arg); break;
    case 'buy': if (buyUpgrade(arg)) { play('upgrade'); render(); } else { play('no'); shake(b); } break;
    case 'sound': save.sound = !save.sound; persist(); unlockAudio(); play('tap'); jouer(); break;
  }
}
