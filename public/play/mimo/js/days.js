// Journées de MIMO : cycle jour/nuit (4 min), énergie (sport), objectifs du matin, sommeil et rêves, nuits blanches,
// petits moments de nuit, mémoire et paroles rares, campagne de 15 jours (une étape tous les 3 jours), bilan d'absence.
import { THREE } from './engine.js';
import { DAY_LEN, FAST, NIGHT_F, SLEEP_F, hourOf, isNight, dayInfo, energyMax, stepOf, STEPS, byId, GAMES, NIGHT_EVENTS, factoryRate, OFFLINE_CAP_H, moodOf } from './data.js';
import { clamp, rand, pick, fmt } from './util.js';

const OBJ = {
  air: { text: (o) => `Fais-le planer ${o.n} secondes`, reward: 50 },
  pet: { text: 'Fais-lui cinq petites tapes affectueuses', reward: 40 },
  fetch: { text: (o) => `Joue ${o.n} fois à la balle avec lui`, reward: 70 },
  dream: { text: 'Laisse-le dormir et regarde-le rêver', reward: 80 },
  sleep: { text: 'Laisse-le dormir toute la nuit', reward: 90 },
  mini: { text: (o) => `Fais ${fmt(o.n)} ${o.g === 'boxe' ? 'à la' : 'au'} ${GAMES[o.g].name}`, reward: 110 },
  contre: { text: 'Place un contre au sac de frappe', reward: 70 },
  hammer: { text: (o) => `Donne ${o.n} coups de marteau`, reward: 50 },
  detach: { text: 'Démonte un membre du mannequin', reward: 80 },
  press: { text: 'Aplatis une pièce à la presse', reward: 90 },
  wreck: { text: 'Touche le mannequin avec la boule', reward: 90 },
  ship: { text: (o) => `Expédie ${o.n} produits`, reward: 100 },
  qc: { text: (o) => `Écarte ${o.n} blocs défectueux`, reward: 80 },
  deprive: { text: 'Empêche-le de dormir cette nuit', reward: 110 },
};
const voice = (t, mood) => (mood === 'craintif' ? t.toLowerCase().replace(/\.$/, '…') : t);

export class Days {
  constructor(G) {
    this.G = G; this.speed = 1; this.asleep = false; this.nextEv = 20; this.lineT = 40; this.zT = 0; this.observe = 0; this.script = null; this.walkTo = null; this.bedX = -0.5;
    const g = new THREE.Group(); const cush = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.28, 28), new THREE.MeshStandardMaterial({ color: 0xffb8d8, roughness: 0.9 })); cush.scale.z = 0.7; cush.position.y = 0.14; g.add(cush);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.16, 12, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })); rim.rotation.x = Math.PI / 2; rim.scale.y = 0.7; rim.position.y = 0.26; g.add(rim);
    g.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } }); g.position.z = -0.9; G.engine.scene.add(g); this.cushion = g;
  }
  get s() { return this.G.s; }
  get night() { return isNight(this.s.f); }
  get hour() { return hourOf(this.s.f); }
  get step() { return stepOf(this.s.day, this.s.endless); }
  place() { const box = this.G.sandbox.box; if (this.G.room?.id !== 'chambre') return; this.bedX = (box.l + box.r) / 2 - 0.55; this.cushion.position.x = this.bedX; }
  say(t, sec = 2.4) { if (!t) return; this.G.ui.say(voice(t, moodOf(this.s.trust).id), sec); }
  remember(k, text) { const mem = this.s.mem; mem.events.push({ d: this.s.day, k, text }); if (mem.events.length > 30) mem.events.shift(); }

  boot(away) { const s = this.s; if (!s.obj.list.length || s.obj.day !== s.day) this.makeObjectives(); this.G.world.setTime(s.f); this.place(); if (away > 600) this.awaySummary(away); this.G.ui.refresh(); }
  awaySummary(sec) {
    const G = this.G, s = this.s; const h = Math.min(OFFLINE_CAP_H, sec / 3600); const r = factoryRate(s); const pts = Math.round(r.perMin * 60 * h * r.value * (1 - r.loss)); if (pts > 0) { G.addPts(pts, undefined, undefined, null, true); s.factory.shipped += Math.round(r.perMin * 60 * h); s.factory.earned += pts; }
    const ev = []; if (pts) ev.push('L\'usine a tourné pendant ton absence.'); if (sec > 3600) ev.push(s.trust >= 60 ? 'Mimo t\'a attendu près de la fenêtre.' : 'Mimo est resté dans son coin.');
    const hh = Math.floor(sec / 3600), mm = Math.floor((sec % 3600) / 60); G.ui.away({ time: hh ? `${hh} h ${String(mm).padStart(2, '0')}` : `${mm} min`, pts, events: ev, capped: sec / 3600 > OFFLINE_CAP_H });
  }
  spend(n) { const s = this.s; if (s.energy < n) { this.G.ui.toast('Plus d\'énergie pour le sport aujourd\'hui. Elle revient au matin.', 'energy'); this.G.audio.play('deny'); this.G.ui.energyShake(); return false; } s.energy -= n; this.G.ui.refresh(); this.G.dirty = true; return true; }

  // ---------- Objectifs (3 maximum, selon ce qui est débloqué) ----------
  makeObjectives() {
    const G = this.G, s = this.s, o = s.owned; const c = []; const add = (x) => c.push(x);
    add({ k: 'air', n: 1.5 }); add({ k: 'pet' }); if (o.ballon) add({ k: 'fetch', n: 3 }); if (s.day >= 2) { add({ k: 'dream' }); add({ k: 'sleep' }); }
    for (const g of Object.keys(GAMES)) if (o[GAMES[g].need]) add({ k: 'mini', g, n: Math.round(Math.max({ boxe: 500, baseball: 2000, basket: 300 }[g], (s.rec[g] || 0) * 0.7) / 50) * 50 });
    if (o.sac) add({ k: 'contre' }); if (o.marteau && o.mannequin) add({ k: 'hammer', n: 10 }); if (o.mannequin) add({ k: 'detach' }); if (o.presse && o.mannequin) add({ k: 'press' }); if (o.boule && o.mannequin) add({ k: 'wreck' });
    if (o.convoyeur) { add({ k: 'ship', n: 15 }); if ((s.mlv.convoyeur || 1) < 3) add({ k: 'qc', n: 3 }); } if (s.day >= 4) add({ k: 'deprive' });
    const list = []; const first = s.day === 1 ? ['air', 'pet'] : []; for (const k of first) { const x = c.find((y) => y.k === k); if (x) list.push(x); }
    const recent = c.filter((x) => ['mini', 'contre', 'hammer', 'detach', 'press', 'wreck', 'ship', 'qc'].includes(x.k)); if (recent.length && list.length < 3) list.push(recent[(Math.random() * recent.length) | 0]);
    while (list.length < 3 && c.length) { const x = c.splice((Math.random() * c.length) | 0, 1)[0]; if (!list.some((y) => y.k === x.k)) list.push(x); }
    s.obj = { day: s.day, list: list.slice(0, 3).map((x) => ({ ...x, done: false, p: 0 })) }; G.ui.refresh();
  }
  objText(o) { const d = OBJ[o.k]; return typeof d.text === 'function' ? d.text(o) : d.text; }
  /** Le jeu signale ce qui se passe : objectifs et mémoire avancent ensemble. */
  note(kind, v) {
    const G = this.G, s = this.s, mem = s.mem;
    if (kind === 'throw') mem.throws++; if (kind === 'hit') mem.hits++; if (kind === 'poke') mem.pokes++; if (kind === 'catch') mem.catches++; if (kind === 'fetch') mem.fetches++; if (kind === 'mini') mem.minis++; if (kind === 'ship') mem.shipped++;
    for (const o of s.obj.list) {
      if (o.done) continue; let ok = false; const k = o.k;
      if (k === 'air' && kind === 'air' && v >= o.n) ok = true; if (k === 'pet' && kind === 'poke') { o.p++; ok = o.p >= 5; } if (k === 'fetch' && kind === 'fetch') { o.p++; ok = o.p >= o.n; }
      if (k === 'dream' && kind === 'dream') ok = true; if (k === 'sleep' && kind === 'rested') ok = true; if (k === 'deprive' && kind === 'deprived') ok = true;
      if (k === 'mini' && kind === 'mini' && v.id === o.g && v.score >= o.n) ok = true; if (k === 'contre' && kind === 'contre') ok = true;
      if (k === 'hammer' && kind === 'hammer') { o.p++; ok = o.p >= o.n; } if (k === 'detach' && kind === 'detach') ok = true; if (k === 'press' && kind === 'press') ok = true; if (k === 'wreck' && kind === 'wreck') ok = true;
      if (k === 'ship' && kind === 'ship') { o.p++; ok = o.p >= o.n; } if (k === 'qc' && kind === 'qc') { o.p++; ok = o.p >= o.n; }
      if (ok) { o.done = true; const r = OBJ[k].reward; G.addPts(r, undefined, undefined, null, true); G.ui.toast(`<small>Objectif réussi</small> ${this.objText(o)} <b>+${r}</b>`, 'check', 'obj'); G.audio.play('objective'); G.haptic('soft'); G.ui.refresh(); }
    }
  }

  // ---------- Temps ----------
  toggleFast() { if (this.night) { this.skipNight(); return; } this.speed = this.speed > 1 ? 1 : FAST; this.G.ui.refresh(); this.G.audio.play(this.speed > 1 ? 'whoosh' : 'click'); }
  skipNight() {
    const G = this.G; if (this.skipping) return; this.skipping = true; this.speed = 1; G.ui.fade(true); G.audio.play('nextday');
    if (!this.asleep && !G.cb.held && G.room.id === 'chambre') this.fallAsleep(true);
    G.tw.at(1.1, () => { const rest = Math.max(0, 1 - this.s.f); if (this.asleep || G.room.id !== 'chambre') this.s.night.slept += rest; this.s.f = 0.999; this.update(0.05); this.skipping = false; G.tw.at(0.5, () => G.ui.fade(false)); });
  }
  update(rdt) {
    const G = this.G, s = this.s; if (G.mini || G.ui.blocking() || !G.started) return;
    const dt = rdt * this.speed; const was = s.f; s.f += dt / DAY_LEN;
    if (was < NIGHT_F && s.f >= NIGHT_F) this.nightfall();
    if (s.f >= 1) { s.f -= 1; this.morning(); }
    G.world.setTime(s.f); G.audio.setNight?.(this.hour >= 20 || this.hour < 6 ? 1 : 0); if (this.speed > 1 && this.night) this.speed = 1;
    if (G.room.id === 'chambre') this.creatureClock(rdt); else if (this.night) { s.night.slept += dt / DAY_LEN; }
    const ev = dayInfo(s.day)?.event; if (ev === 'finale' && !s.events.finale && s.f > NIGHT_F - 0.05 && G.room.id === 'chambre' && !this.script) this.finale();
    if (this.night && G.room.id === 'chambre') { this.nextEv -= dt; if (this.nextEv <= 0) { this.nextEv = rand(18, 30); this.nightEvent(); } }
    this.lineT -= dt; if (this.lineT <= 0) { this.lineT = rand(50, 90); this.ambient(); }
    if (this.script) this.script(rdt);
  }
  creatureClock(dt) {
    const G = this.G, b = G.cb, c = G.creature, s = this.s; const h = this.hour; c.tired = clamp(s.mem.debt * 0.3 + (h >= 19 && h < 23 ? (h - 19) * 0.12 : 0));
    if (this.asleep) { s.night.slept += dt * this.speed / DAY_LEN; b.walk = 0; c.sleepT = 1; this.zT -= dt; if (this.zT <= 0) { this.zT = 1.4; G.ui.zzz(G.engine.toScreen(c.headWorld())); } this.observe = G.sandbox.ptr ? 0 : this.observe + dt; if (b.held || b.speed > 3) this.wake(); if (!this.night && h >= 6) this.wake(true); }
    else { c.sleepT = 0; if ((this.night && h >= 22) || (h < 6 && this.night)) this.tryBed(); }
  }
  tryBed() { const G = this.G, b = G.cb; if (this.script || b.held || G.sandbox.flying || !b.ground || G.sandbox.fetch) return; if (this.wokeUntil && G.time < this.wokeUntil) return; if (Math.abs(b.x - this.bedX) > 0.25) { this.walkTo = this.bedX; return; } this.fallAsleep(); }
  fallAsleep(silent) { const G = this.G; this.asleep = true; this.walkTo = null; G.cb.walk = 0; G.creature.sleepT = 1; this.observe = 0; if (!silent) G.audio.play('sleep'); G.sandbox.ai.state = 'sleep'; G.ui.say(null); }
  wake(morning) {
    const G = this.G, s = this.s; if (!this.asleep) return; this.asleep = false; G.creature.sleepT = 0; G.ui.dream(null); G.sandbox.ai.state = 'wander'; G.sandbox.ai.t = 0;
    if (morning) { G.audio.play('wake'); G.creature.express({ happy: s.trust >= 50 ? 1 : 0, mouth: 0.8, arm: 1, squint: 0.5 }, 1.5); return; }
    s.night.woke++; this.wokeUntil = G.time + 9; G.creature.express({ eyeOpen: 0.55, brow: -0.6, mouth: 0.3, tears: s.night.woke >= 2 ? 0.5 : 0 }, 2.5);
    if (s.night.woke === 1) this.say('Laisse-moi dormir…'); else if (s.night.woke === 3) { this.say('Bon. Je ne dors pas, alors.'); s.night.deprived = true; G.discover('insomnie', 'Nuit blanche', 20); }
  }
  nightfall() { const G = this.G; this.nextEv = rand(10, 16); G.audio.play('night'); if (G.room.id === 'chambre') G.ui.toast('La nuit tombe. Mimo bâille.', 'moon'); else G.ui.toast('La nuit tombe : Mimo est parti se coucher dans sa chambre.', 'moon'); this.s.night = { slept: 0, woke: 0, seen: [], deprived: false }; G.onNightfall?.(); }
  morning() {
    const G = this.G, s = this.s, mem = s.mem; const n = s.night; const rested = n.slept > 0.11 && !n.deprived;
    if (n.deprived || (n.slept < 0.04 && n.woke >= 1)) { mem.deprived++; mem.debt = Math.min(3, mem.debt + 1); G.trust(-8); this.note('deprived'); this.remember('nuit', 'Il n\'a pas dormi.'); }
    else if (rested) { mem.sleeps++; mem.debt = Math.max(0, mem.debt - 1); G.trust(+4); this.note('rested'); }
    if (this.asleep) this.wake(true);
    const stepBefore = this.step; s.day++; if (s.day > 15) s.endless = true; const stepNow = this.step;
    s.energy = energyMax(stepNow); s.free = 0; s.night = { slept: 0, woke: 0, seen: [], deprived: false }; this.makeObjectives(); const info = dayInfo(s.day);
    G.ui.banner(s.day <= 15 ? `Jour ${s.day}` : `Jour ${s.day} · mode infini`, s.day <= 15 ? info.title : 'Les machines tournent, Mimo grandit.', 'day');
    if (stepNow > stepBefore) { const st = STEPS[stepNow - 1]; G.tw.at(2.6, () => { G.ui.banner(`Étape ${stepNow} · ${st.title}`, st.text, 'event'); G.ui.dot('shop', true); G.ui.refresh(); G.audio.play('unlock'); }); }
    G.tw.at(stepNow > stepBefore ? 5.4 : 3, () => this.say(n.deprived ? 'Je n\'ai pas dormi… tu étais là.' : s.day <= 15 ? info.intro : 'Encore un matin.', 3));
    G.save(); G.ui.refresh();
  }

  // ---------- La nuit : seulement Mimo, sa chambre, ses rêves ----------
  nightEvent(force) {
    const G = this.G, s = this.s; const list = NIGHT_EVENTS.filter((e) => (!e.cond || e.cond(G)) && !s.night.seen.includes(e.id) && e.sleep === this.asleep);
    const e = force ? NIGHT_EVENTS.find((x) => x.id === force) : pick(list); if (!e) return; s.night.seen.push(e.id); this[`ev_${e.id}`]?.(e);
  }
  seen(e, pts = 25) { this.G.discover(`nuit_${e.id}`, e.name, pts); this.remember('nuit', e.name); }
  ev_reve(e) {
    const G = this.G, mem = this.s.mem; const icons = ['star', 'heart']; if (G.has('ballon')) icons.push('ball'); if (G.has('sac')) icons.push('glove'); if (G.has('convoyeur')) icons.push('gear'); if (this.s.trust < 40) icons.push('hand');
    this.observe = 0; G.ui.dream(icons.slice(-3), this.s.trust < 35); let t = 0;
    this.script = (dt) => { t += dt; if (!this.asleep) { G.ui.dream(null); this.script = null; return; } if (this.observe > 5 && !this.dreamDone) { this.dreamDone = true; this.seen(e, 30); this.note('dream'); mem.dreams++; } if (t > 8) { G.ui.dream(null); this.script = null; this.dreamDone = false; } };
  }
  ev_etoiles(e) { const G = this.G; G.creature.lookAt.set(0.3, 1); G.creature.sitT = 1; G.tw.at(5, () => (G.creature.sitT = 0)); this.say('Un… deux… trois…'); this.seen(e); }
  ev_boite(e) { const G = this.G; this.walkTo = 3.6; G.tw.at(2.5, () => { G.audio.play('lullaby'); G.creature.express({ happy: 1, smile: 1 }, 3); for (let i = 0; i < 6; i++) G.tw.at(i * 0.4, () => G.engine.particles.burst(new THREE.Vector3(3.8, 3.8, -4.4), 1, { shape: 'note', color: [0xff8fb8, 0x9fd8ff, 0xffd36b], speed: 0.4, up: 0.8, life: 2, size: 0.35, additive: false })); this.seen(e); }); }
  ev_peluche(e) { const G = this.G; G.creature.express({ cover: 1, smile: 0.8, blush: 1 }, 4); this.seen(e); }
  ev_cauchemar(e) { const G = this.G; this.asleep = false; G.creature.sleepT = 0; G.creature.express({ eyeOpen: 1.35, pupil: 0.6, mouth: 0.5, tears: 1, brow: -1 }, 3); G.creature.shiver = 1; G.tw.at(2, () => (G.creature.shiver = 0)); G.audio.voice('scared', 2); this.wokeUntil = G.time + 8; this.say('J\'ai fait un mauvais rêve…'); this.seen(e); }

  // ---------- Paroles : rares, courtes, selon la mémoire et l'humeur ----------
  ambient() {
    const G = this.G, s = this.s, mem = s.mem, h = this.hour, mood = moodOf(s.trust).id; if (this.asleep || G.room.id === 'usine' && Math.random() < 0.5) return; if (G.sandbox.flying || G.cb.held) return;
    const L = [];
    if (h < 9) L.push(['matin', { joueur: 'Bonjour ! On joue ?', calme: 'Bonjour.', prudent: 'Bonjour…', craintif: '…bonjour.' }[mood]]);
    if (s.day >= 3) L.push(['premier', 'Tu te souviens de notre premier jour ?']);
    if (mem.throws >= 40) L.push(['compte', `Tu m'as lancé ${mem.throws} fois. J'ai compté.`]);
    if (mem.debt > 0) L.push(['dette', 'Je suis fatigué…']);
    if (mem.sleeps >= 2 && mood !== 'craintif') L.push(['revetoi', 'J\'ai rêvé de toi.']);
    if (mem.fetches >= 5 && G.has('ballon')) L.push(['balle', 'On joue à la balle ?']);
    if (G.room.id === 'atelier') L.push(['atelier', 'Il ne sent rien, le mannequin ? Tu es sûr ?']);
    if (G.room.id === 'usine') L.push(['usine', 'Ça fait boum, boum… J\'aime bien.']);
    if (G.room.id === 'sport') L.push(['sport', 'Je compte tes coups !']);
    if (mood === 'craintif') L.push(['peur', 'Tu peux être doux, s\'il te plaît ?']);
    if (mood === 'joueur' && s.day >= 5) L.push(['merci', 'Je suis content que tu sois là.']);
    if (h >= 18 && h < 20.5) L.push(['soir', 'Il fait sombre… tu restes ?']);
    const fresh = L.filter(([k]) => mem.lastLine[k] !== s.day); if (!fresh.length || Math.random() < 0.4) { this.silent(); return; } const [k, t] = pick(fresh); mem.lastLine[k] = s.day; this.say(t, 3);
  }
  silent() { const G = this.G, c = G.creature; const r = Math.random(); if (r < 0.35) { c.lookAt.set(0, 0); c.express({ eyeOpen: 1.1, smile: 0.3 }, 3); } else if (r < 0.6) { c.express({ eyeOpen: 0.7, mouth: 0.15 }, 1.6); c.kick(4); G.audio.play('breath'); } else if (r < 0.85) { c.sitT = 1; G.tw.at(rand(3, 6), () => (c.sitT = 0)); } else c.express({ cover: 1, eyeOpen: 0.8 }, 2.2); }

  /** Jour 15 : Mimo t'offre son dessin. Puis le mode infini. */
  finale() { const G = this.G, s = this.s; s.events.finale = 1; this.walkTo = (G.sandbox.box.l + G.sandbox.box.r) / 2; G.ui.banner('Un dessin', 'Mimo a quelque chose pour toi.', 'event');
    G.tw.at(3, () => { G.creature.lookAt.set(0, 0); G.creature.express({ happy: 1, smile: 1.4, blush: 1.2, arm: 1 }, 3); this.say(s.trust >= 50 ? 'C\'est nous deux. Merci d\'être là.' : 'C\'est nous deux. Sois gentil, d\'accord ?', 3.5); });
    G.tw.at(7, () => { s.endless = true; G.discover('finale', 'Fin de la campagne', 150); G.ui.banner('Mode infini', 'Les jours continuent, l\'usine aussi.', 'event'); G.save(); }); }
}
