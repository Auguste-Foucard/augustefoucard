// Écran de partie : HUD, gestes, conseils, choix et fin de partie.
import { DICE } from '../data/dice.js';
import { ENEMIES } from '../data/enemies.js';
import { PERKS } from '../data/perks.js';
import { MAPS } from '../data/maps.js';
import { BALANCE as B } from '../data/balance.js';
import { MILESTONES, crystalsFor } from '../data/progression.js';
import { Game } from '../engine/game.js';
import { Renderer } from '../render/renderer.js';
import { save, persist, runMeta } from '../save.js';
import { $, icon, die, foe, hydrate, openSheet, closeSheet, sheetOpen, dismissSheet, shake, fr } from './dom.js';
import { statRows } from './menus.js';
import { play } from '../audio.js';

const STEP = 1 / 60;
const el = {};
let game = null, rd = null, exitTo = null, acc = 0, paused = false, prevBest = 0, drag = null, focus = null, toasts = [], toastT = 0, runId = 0;

export function initBattle(onExit) {
  exitTo = onExit;
  for (const id of ['battle', 'field', 'pause', 'speed', 'wave', 'lives', 'energy', 'coach', 'toast', 'chips', 'summon', 'launch', 'card', 'controls', 'ghost', 'foot', 'top', 'bossbar']) el[id] = $('#' + id);
  rd = new Renderer(el.field);
  el.pause.innerHTML = icon('pause');
  el.pause.onclick = () => pause();
  el.speed.onclick = () => { save.speed = save.speed === 2 ? 1 : 2; persist(); play('tap'); hud(true); };
  el.launch.onclick = startWave;
  el.field.addEventListener('pointerdown', down);
  el.summon.addEventListener('pointerdown', (e) => { if (game?.hand) beginDrag(e, { hand: true }); });
  el.summon.addEventListener('click', () => { if (!game.hand) summon(); else if (!drag?.moved) coach(); });
  addEventListener('pointermove', moveDrag);
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', cancelDrag);
  el.card.addEventListener('click', cardClick);
  bindChips();
  addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => { if (document.hidden && game?.phase === 'wave' && !paused) pause(); });
  addEventListener('keydown', (e) => {
    if (!game || e.repeat) return;
    if (e.key === 'Escape') { if (sheetOpen()) dismissSheet(); else if (focus) select(null); else pause(); return; }
    if (sheetOpen() || e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.key === ' ') { e.preventDefault(); startWave(); } else if (e.key === 'i' && !game.hand) summon(); else if (e.key === 'p') pause();
  });
}
export const inBattle = () => !!game;

// Clôt proprement une partie gardée en réserve : ses cristaux sont versés.
function settle(run) {
  save.crystals += crystalsFor({ cleared: run.cleared, bosses: run.bosses, previousBest: run.prevBest ?? save.best }).total;
  save.games++; save.run = null; persist();
}
export function startBattle(resume) {
  let restored = null;
  if (save.run) {
    if (resume) { try { restored = Game.restore(save.run); prevBest = save.run.prevBest ?? save.best; } catch { save.run = null; } } else settle(save.run);
  }
  if (restored) game = restored;
  else {
    prevBest = save.best;
    const first = !save.tips.merge && ['impact', 'rafale'].every((d) => save.deck.includes(d));
    game = new Game({ deck: save.deck, map: save.map, seed: (Math.random() * 2 ** 32) >>> 0, meta: runMeta(), script: first ? ['impact', 'rafale', 'impact'] : [] });
  }
  runId++; acc = 0; paused = false; focus = null; drag = null; toasts = []; toastT = 0;
  el.toast.className = '';
  rd.ui = { selected: null, dragging: null, placing: false, hover: -1, rangeAt: null };
  rd.setGame(game);
  buildChips(); select(null); hud(true); layout(); keep(); coach();
  if (game.phase === 'perk') showPerks(); else if (game.phase === 'victory') victory();
}
export function layout() {
  if (!game) return;
  rd.resize(el.top.offsetTop + el.top.offsetHeight + 2, el.foot.offsetHeight);
}
// Sauvegarde de la partie, uniquement quand le terrain est au repos.
function keep() {
  if (game.phase === 'wave' || game.phase === 'over') return;
  save.run = { ...game.serialize(), prevBest }; persist();
}

export function tick(dt) {
  if (!game) return;
  if (!paused) {
    acc += Math.min(0.1, dt) * save.speed;
    while (acc >= STEP) { game.update(STEP); acc -= STEP; }
  }
  if (game.events.length) { const list = game.events; game.events = []; for (const ev of list) { rd.onEvent(ev); react(ev); if (!game) return; } }
  rd.ui.placing = !!game.hand;
  rd.draw(paused ? 0 : Math.min(0.1, dt) * (game.phase === 'wave' ? save.speed : 1));
  hud();
  if (toastT > 0 && (toastT -= dt) <= 0) { el.toast.className = ''; setTimeout(nextToast, 220); }
}

// ───────── Réactions aux événements ─────────
function react(ev) {
  switch (ev.type) {
    case 'place': case 'move': play('place'); coach(); break;
    case 'merge': play('merge', ev.die.level); if (!save.tips.merge) { save.tips.merge = 1; persist(); } coach(); break;
    case 'upgrade': play('upgrade'); if (!save.tips.up) { save.tips.up = 1; persist(); } coach(); break;
    case 'kill': if (ev.enemy.def.boss) play(ev.enemy.def.hidden ? 'blast' : 'bossDown'); else play('kill'); break;
    case 'blast': play('blast'); break;
    case 'lightning': play('zap'); break;
    case 'energy': bump(el.energy); break;
    case 'leak': play('leak'); bump(el.lives, 'hurt'); break;
    case 'silence': play('boss'); if (!save.tips.silence) { save.tips.silence = 1; persist(); say(null, 'Emplacements visés', 'Déplacez ces dés avant l’impact.'); } break;
    case 'waveStart': play('wave'); announce(); break;
    case 'spawn': if (ev.enemy.def.boss && !ev.enemy.def.hidden) play('boss'); break;
    case 'waveEnd': waveEnd(ev); break;
    case 'perks': setTimeout(showPerks, 650, runId); break;
    case 'victory': setTimeout(victory, 900, runId); break;
    case 'over': play('over'); select(null); cancelDrag(); setTimeout(finish, 900, runId); break;
  }
}
function waveEnd(ev) {
  play('clear'); bump(el.energy);
  const before = save.best;
  if (game.cleared > save.best) {
    save.best = game.cleared;
    for (const m of MILESTONES) if (m.wave > before && m.wave <= save.best) {
      if (m.type === 'die') { save.fresh.push(m.id); say(die(m.id, 1, 36), `${DICE[m.id].name} débloqué`, 'À découvrir à la fin de la partie.'); } else say(null, `${MAPS[m.id].name} débloquée`, 'Un nouveau terrain vous attend.');
    }
  }
  keep(); coach();
}
function announce() {
  for (const [type] of currentWave()) {
    const d = ENEMIES[type];
    if (d.boss && !d.mini) say(foe(type, 46), d.name, d.tip, true);
    else if (!save.seen[type]) say(foe(type, 46), d.name, d.tip);
    if (!save.seen[type]) { save.seen[type] = 1; persist(); }
  }
}
const currentWave = () => { const seen = new Set(); return game.queue.filter((q) => !seen.has(q.type) && seen.add(q.type)).map((q) => [q.type]); };
function say(pic, title, text) { toasts.push([pic, title, text]); if (toastT <= 0) nextToast(); }
function nextToast() {
  if (toastT > 0 || !toasts.length || !game) return;
  const [pic, title, text] = toasts.shift();
  el.toast.innerHTML = `${pic || ''}<div><b>${title}</b><span>${text}</span></div>`;
  hydrate(el.toast); el.toast.className = 'on'; toastT = 4.2;
}
function bump(node, cls = 'bump') { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }

// ───────── HUD ─────────
let shown = {};
function hud(force) {
  if (force) shown = {};
  const g = game, set = (k, v, f) => { if (shown[k] !== v) { shown[k] = v; f(v); } };
  const next = g.phase === 'prep' || g.phase === 'perk' ? g.wave + 1 : g.wave;
  set('wave', next, (v) => { el.wave.innerHTML = `Vague <b>${v}</b>`; });
  set('lives', g.lives, (v) => { el.lives.innerHTML = icon('heart') + v; el.lives.setAttribute('aria-label', `${v} points de vie`); });
  set('energy', Math.floor(g.energy), (v) => { el.energy.innerHTML = icon('bolt') + v; el.energy.setAttribute('aria-label', `${v} énergies`); });
  set('speed', save.speed, (v) => { el.speed.textContent = `×${v}`; el.speed.setAttribute('aria-label', `Vitesse ×${v}`); el.speed.classList.toggle('on', v === 2); });
  const why = g.canSummon();
  set('summon', `${g.hand ? g.hand.family + g.hand.level : ''}|${g.summonCost}|${why}`, () => {
    el.summon.classList.toggle('hold', !!g.hand);
    el.summon.classList.toggle('dim', !!why && !g.hand);
    el.summon.innerHTML = g.hand ? `${die(g.hand.family, g.hand.level, 42)}<span>${DICE[g.hand.family].name}<small>À placer</small></span>` : `<span>${why === 'full' ? 'Terrain plein' : 'Invoquer'}</span><em>${icon('bolt')}${g.summonCost}</em>`;
    hydrate(el.summon);
  });
  set('launch', g.phase === 'wave', (w) => { el.launch.classList.toggle('running', w); el.launch.innerHTML = w ? '<i class="bar"><i></i></i>' : icon('play'); el.launch.setAttribute('aria-label', w ? 'Vague en cours' : `Lancer la vague ${next}`); });
  if (g.phase === 'wave') {
    // Avancement de la vague : ennemis restants sur le total.
    const left = g.queue.length + g.enemies.length; if (shown.total === undefined || left > shown.total) shown.total = left;
    set('prog', Math.round((1 - left / shown.total) * 50) * 2, (v) => { const b = $('.bar i', el.launch); if (b) b.style.width = v + '%'; });
  } else shown.total = undefined;
  for (const c of el.chips.children) {
    const f = c.dataset.f, cost = g.upgradeCost(f), n = g.ups[f];
    set('c' + f, `${cost}|${n}|${cost !== null && g.energy >= cost}`, () => { c.classList.toggle('dim', cost === null || g.energy < cost); $('small', c).innerHTML = cost === null ? 'Max' : `${icon('bolt')}${cost}`; $('b', c).textContent = n ? `+${n}` : ''; });
  }
  const boss = g.waveBoss && !g.waveBoss.dead && g.phase === 'wave' ? g.waveBoss : null;
  set('bossOn', boss ? boss.type : '', (v) => { el.bossbar.className = v ? 'on' : ''; if (v) el.bossbar.innerHTML = `<span>${ENEMIES[v].name}</span><i><i></i></i>`; });
  if (boss) set('bossHp', Math.ceil((boss.hp / boss.max) * 100), (v) => { $('i i', el.bossbar).style.width = v + '%'; });
  if (focus && shown.focus !== focusKey()) card();
}

function buildChips() {
  el.chips.innerHTML = game.deck.map((f) => `<button class="chip" data-f="${f}" aria-label="Améliorer ${DICE[f].name}">${die(f, 1, 34)}<b></b><small></small></button>`).join('');
  hydrate(el.chips);
}
// Toucher : améliorer la famille. Maintenir : voir ses statistiques.
function bindChips() {
  let timer = 0, held = false, armed = null;
  el.chips.addEventListener('pointerdown', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    armed = c; held = false; clearTimeout(timer);
    timer = setTimeout(() => { held = true; play('tap'); focus = { family: c.dataset.f }; rd.ui.selected = null; card(); }, 380);
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.chips.addEventListener(t, () => clearTimeout(timer));
  el.chips.addEventListener('contextmenu', (e) => e.preventDefault());
  el.chips.addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c || held) { held = false; return; }
    if (game.upgrade(c.dataset.f)) { bump(c); keep(); } else { play('no'); shake(c); if (game.energy < (game.upgradeCost(c.dataset.f) ?? 0)) bump(el.energy, 'hurt'); }
  });
}

// ───────── Fiche d'un dé (remplace les commandes tant qu'il est sélectionné) ─────────
const focusKey = () => (focus.die ? `${focus.die.id}|${focus.die.level}|${focus.die.stats?.dmg}|${focus.die.stats?.interval}|${focus.die.stats?.special}|${!!twin(focus.die)}|${game.active}` : `${focus.family}|${game.ups[focus.family]}`);
const twin = (d) => game.dice.filter((o) => game.canMerge(d, o)).sort((a, b) => a.id - b.id)[0];
function select(d) { focus = d ? { die: d } : null; rd.ui.selected = d; if (d) play('tap'); card(); coach(); }
function card() {
  if (focus?.die && !game.dice.includes(focus.die)) { focus = null; rd.ui.selected = null; }
  el.card.hidden = !focus; el.controls.style.visibility = focus ? 'hidden' : ''; el.controls.inert = !!focus;
  if (!focus) return;
  shown.focus = focusKey();
  const d = focus.die, id = d ? d.family : focus.family, f = DICE[id], level = d ? d.level : 1;
  const s = d ? d.stats : Game.baseStats(id, 1, { up: game.ups[id], mastery: game.meta.mastery[id] || 0 });
  el.card.innerHTML = `${die(id, level, 50)}<div class="info"><b>${f.name}</b><p>${f.desc}</p></div><button class="x" data-c="close" aria-label="Fermer">${icon('close')}</button>
    <dl>${statRows(id, level, s).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${d ? `<div class="acts"><button data-c="merge"${twin(d) ? '' : ' disabled'}>${level >= B.maxLevel ? 'Niveau maximal' : twin(d) ? 'Fusionner' : 'Aucun jumeau'}</button><button class="quiet" data-c="recycle">Recycler ${icon('bolt')}${game.recycleValue(d)}</button></div>` : ''}`;
  hydrate(el.card);
}
function cardClick(e) {
  const b = e.target.closest('[data-c]'); if (!b) return;
  if (b.dataset.c === 'close') { play('tap'); return select(null); }
  const d = focus?.die; if (!d) return;
  if (b.dataset.c === 'merge') { const t = twin(d); if (t) { game.merge(t, d); keep(); card(); } }
  if (b.dataset.c === 'recycle' && game.recycle(d)) { play('place'); select(null); keep(); coach(); }
}

// ───────── Actions et gestes ─────────
function summon() {
  if (focus) select(null);
  const r = game.summon();
  if (r.ok) { play('summon'); keep(); coach(); return; }
  play('no'); shake(el.summon);
  if (r.why === 'energy') bump(el.energy, 'hurt');
  if (r.why === 'full') hint('Fusionnez ou recyclez un dé pour faire de la place');
}
function startWave() {
  if (game.phase !== 'prep') return;
  if (!game.dice.length) { play('no'); shake(el.launch); coach(); return; }
  if (focus) select(null);
  keep(); game.startWave(); coach();
}
function down(e) {
  if (!game?.active || (e.button ?? 0) > 0) return;
  const p = rd.toField(e.clientX, e.clientY), slot = rd.slotAt(p);
  if (game.hand && slot >= 0) {
    if (game.place(slot)) { keep(); return; }
    play('no'); hint(game.freeSlots.length ? 'Choisissez un emplacement libre' : 'Posez-le sur un dé identique, ou libérez une place'); return;
  }
  const d = slot >= 0 ? game.dieAt(slot) : null;
  if (d) return beginDrag(e, { die: d });
  if (focus) return select(null);
  if (game.phase === 'prep') { const pv = (rd.preview || []).find((q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < 24 ** 2); if (pv) { const n = ENEMIES[pv.type]; toasts = []; toastT = 0; say(foe(pv.type, 46), n.name, n.tip); play('tap'); } }
}
function beginDrag(e, what) { drag = { ...what, id: e.pointerId, sx: e.clientX, sy: e.clientY, touch: e.pointerType !== 'mouse', moved: false }; }
function moveDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 8) return;
    if (drag.die && !game.dice.includes(drag.die)) return cancelDrag();
    drag.moved = true;
    if (focus) select(null);
    const d = drag.hand ? game.hand : drag.die; if (!d) return cancelDrag();
    if (drag.die) rd.ui.dragging = drag.die;
    el.ghost.innerHTML = die(d.family, d.level, Math.round(44 * rd.s * 1.12)); hydrate(el.ghost); el.ghost.className = 'on'; play('tap');
  }
  const y = e.clientY - (drag.touch ? 34 : 0);
  el.ghost.style.transform = `translate(${e.clientX}px,${y}px)`;
  const slot = rd.slotAt(rd.toField(e.clientX, y), 36);
  drag.slot = slot; rd.ui.hover = slot;
  const range = drag.die ? drag.die.stats.range : (DICE[game.hand?.family]?.range || 0) * (1 + game.mods.range);
  rd.ui.rangeAt = slot >= 0 && range ? { ...game.slots[slot], range, family: (drag.die || game.hand).family } : null;
}
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  if (!d.moved) { cancelDrag(); if (d.die && game?.active) select(focus?.die === d.die ? null : d.die); return; }
  setTimeout(() => { if (drag === d) drag = null; }); // laisse le « click » du bouton voir que l'on a glissé
  clearGhost();
  if (!game?.active || d.slot === undefined || d.slot < 0) return;
  if (d.hand) { if (!game.place(d.slot)) play('no'); else keep(); return; }
  if (!game.dice.includes(d.die) || d.slot === d.die.slot) return;
  const other = game.dieAt(d.slot);
  if (other && game.canMerge(d.die, other)) { game.merge(d.die, other); keep(); return; }
  if (game.move(d.die, d.slot)) { keep(); return; }
  play('no');
  hint(other ? 'Une fusion demande deux dés identiques, de même niveau' : 'Les dés se déplacent entre les vagues');
}
function clearGhost() { el.ghost.className = ''; rd.ui.dragging = null; rd.ui.rangeAt = null; rd.ui.hover = -1; }
function cancelDrag() { drag = null; clearGhost(); }

// ───────── Conseils de première partie ─────────
let hintT = 0;
function hint(t) { el.coach.textContent = t; el.coach.className = 'on'; clearTimeout(hintT); hintT = setTimeout(() => { hintT = 0; coach(); }, 2300); }
function coach() {
  if (hintT || !game) return;
  if (focus) { el.coach.className = ''; return; }
  let t = '', pulse = null; const g = game, tips = save.tips;
  if (!tips.merge || !tips.up) {
    const pair = g.dice.some((d) => twin(d));
    if (g.hand) t = 'Touchez un emplacement pour poser le dé';
    else if (!g.dice.length) { t = 'Invoquez votre premier dé'; pulse = el.summon; } else if (g.wave === 0 && g.dice.length === 1) { t = 'Encore un dé pour tenir le chemin'; pulse = el.summon; } else if (g.wave === 0) { t = 'Lancez la première vague'; pulse = el.launch; } else if (!tips.merge && pair && g.active) t = 'Glissez un dé sur son jumeau';
    else if (!tips.merge && g.wave === 1 && g.phase === 'prep' && !g.canSummon()) { t = 'Invoquez pour trouver un jumeau'; pulse = el.summon; } else if (tips.merge && !tips.up && g.wave >= 2 && g.phase === 'prep' && g.deck.some((f) => g.energy >= g.upgradeCost(f))) { t = 'Touchez un dé ci-dessous pour renforcer sa famille'; pulse = el.chips; }
  }
  for (const b of [el.summon, el.launch, el.chips]) b.classList.toggle('pulse', b === pulse);
  el.coach.className = t ? 'on' : ''; if (t) el.coach.textContent = t;
}

// ───────── Feuilles : pause, choix, fin ─────────
function pause() {
  if (!game || sheetOpen() || !game.active) return;
  paused = true; cancelDrag();
  const mine = [...new Set(game.perks)];
  openSheet(`<h2>Pause</h2>${mine.length ? `<ul class="mine">${mine.map((id) => `<li><span class="em">${icon(PERKS[id].icon)}</span><div><b>${PERKS[id].name}</b><small>${PERKS[id].text}</small></div></li>`).join('')}</ul>` : ''}
    <button class="big" data-act="close">Reprendre</button>
    <div class="pair"><button data-act="sound">${icon(save.sound ? 'sound' : 'mute')}Son ${save.sound ? 'activé' : 'coupé'}</button><button data-act="home">Quitter</button></div>
    <button class="link" data-act="quit">Terminer la partie</button>`, {
    sound(_, b) { save.sound = !save.sound; persist(); b.innerHTML = `${icon(save.sound ? 'sound' : 'mute')}Son ${save.sound ? 'activé' : 'coupé'}`; play('tap'); },
    home() {
      const inWave = game.phase === 'wave';
      openSheet(`<h2>Quitter ?</h2><p class="soft">${inWave ? `La partie reprendra au début de la vague ${game.wave}.` : 'La partie reprendra ici.'}</p><button class="big" data-act="go">Quitter</button><button class="link" data-act="close">Continuer à jouer</button>`, { go() { closeSheet(); leave(); } }, { close: unpause });
    },
    quit() { openSheet(`<h2>Terminer la partie ?</h2><p class="soft">Vous gardez vos cristaux et vos déblocages.</p><button class="big" data-act="go">Terminer</button><button class="link" data-act="close">Continuer à jouer</button>`, { go() { closeSheet(); finish(); } }, { close: unpause }); },
  }, { close: unpause });
}
function unpause() { paused = false; }
function leave() { game = null; exitTo(); }

function showPerks(id = runId) {
  if (!game || id !== runId || game.phase !== 'perk') return;
  select(null); cancelDrag(); keep();
  const cards = () => `<h2>Choisissez une amélioration</h2><div class="perks">${game.perkChoices.map((p, i) => `<button data-act="pick" data-arg="${p}" style="--i:${i}"><span class="em">${icon(PERKS[p].icon)}</span><span><b>${PERKS[p].name}</b><small>${PERKS[p].text}</small></span></button>`).join('')}</div>${game.rerolls ? `<button class="link" data-act="reroll">${icon('reroll')}Relancer (${game.rerolls})</button>` : ''}`;
  openSheet(cards(), {
    pick(p) { if (game.choosePerk(p)) { play('merge', 4); closeSheet(); hud(true); keep(); coach(); } },
    reroll() { if (game.reroll()) { play('summon'); closeSheet(); showPerks(); } },
  }, { kind: 'mid' });
}
function victory(id = runId) {
  if (!game || id !== runId || game.phase !== 'victory') return;
  play('unlock'); keep();
  openSheet(`<div class="center">${foe('anomalie', 110)}<h2>Chapitre terminé</h2><p>L’Anomalie est tombée. Le chemin, lui, continue : jusqu’où tiendrez-vous ?</p></div><button class="big" data-act="more">Continuer sans fin</button><button class="link" data-act="end">Terminer ici</button>`, {
    more() { closeSheet(); game.continueEndless(); if (game.phase === 'prep') keep(); }, end() { closeSheet(); finish(); },
  }, { kind: 'mid' });
}
function finish(id = runId) {
  if (!game || id !== runId) return;
  const c = crystalsFor({ cleared: game.cleared, bosses: game.bosses, previousBest: prevBest });
  // Si l'onglet a été fermé puis repris, on révèle aussi les déblocages de la première moitié.
  const news = MILESTONES.filter((m) => m.wave > prevBest && m.wave <= game.cleared);
  save.crystals += c.total; save.games++; save.run = null; persist();
  const g = game, record = g.cleared > prevBest;
  paused = true;
  const reveal = () => { const m = news.shift(); if (m) unlockScene(m, reveal); else summary(); };
  const summary = () => {
    const next = MILESTONES.find((m) => m.wave > save.best);
    const rows = [['Vagues terminées', c.base], ['Profondeur', c.depth], ['Boss vaincus', c.boss], ['Nouveau record', c.record]].filter((r) => r[1] > 0);
    openSheet(`<div class="center"><h2 class="huge">Vague ${g.cleared}</h2><p>${record ? 'Nouveau record' : `Record : vague ${save.best}`}</p></div>
      <dl class="gain">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>+${v}</dd></div>`).join('')}<div class="sum"><dt>Cristaux</dt><dd>${icon('gem')}<span id="count">0</span></dd></div></dl>
      ${next ? `<p class="soft center">Vague ${next.wave} pour débloquer ${next.type === 'die' ? DICE[next.id].name : MAPS[next.id].name}</p>` : ''}
      <button class="big" data-act="again">Rejouer</button><button class="link" data-act="home">Retour</button>`, {
      again() { closeSheet(); startBattle(false); }, home() { closeSheet(); leave(); },
    }, { kind: 'mid' });
    const t0 = performance.now(), n = $('#count');
    const step = () => { if (!n.isConnected) return; const u = Math.min(1, (performance.now() - t0) / 900); n.textContent = fr(Math.round(c.total * (1 - (1 - u) ** 3))); if (u < 1) requestAnimationFrame(step); };
    step();
  };
  reveal();
}
function unlockScene(m, then) {
  const isDie = m.type === 'die', f = isDie ? DICE[m.id] : null;
  openSheet(`<div class="unlock" style="--c:${isDie ? f.color : '#5DB87F'};--l:${isDie ? f.light : '#BFE5CB'}"><div class="rays">${Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg;--i:${i}"></i>`).join('')}</div>
    ${isDie ? die(m.id, 1, 128) : `<span class="mapbig">${icon('map')}</span>`}<h2 class="huge">${isDie ? f.name : MAPS[m.id].name}</h2><p>${isDie ? f.desc : 'Un nouveau terrain, au chemin enroulé.'}</p></div>
    <button class="big" data-act="next">${isDie ? 'Ajouter à la collection' : 'Continuer'}</button>`, { next() { closeSheet(); then(); } }, { kind: 'full' });
  play('unlock');
}
