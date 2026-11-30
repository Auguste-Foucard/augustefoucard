// Journées : cycle jour/nuit (4 min), énergie, objectifs du matin, sommeil et rêves, événements nocturnes,
// mémoire de la créature et campagne de 15 jours (un événement majeur tous les trois jours), puis mode infini.
import { THREE } from './engine.js';
import { DAY_LEN, FAST, NIGHT_F, SLEEP_F, hourOf, isNight, CAMPAIGN, dayInfo, energyMax, byId, SHOP, STAGES, stageProgress, NIGHT_EVENTS, GAMES, MACHINES } from './data.js';
import { clamp, rand, pick, damp, fmt } from './util.js';

const OBJ = {
  disc: { text: 'Découvre quelque chose de nouveau', reward: 60 },
  night: { text: 'Découvre un événement nocturne', reward: 90 },
  dream: { text: 'Regarde-le rêver', reward: 80 },
  combo: { text: (o) => `Fais un combo ×${o.n}`, reward: 70 },
  air: { text: (o) => `Fais-le planer ${o.n} secondes`, reward: 60 },
  mini: { text: (o) => `Fais ${fmt(o.n)} ${o.g === 'boxe' ? 'à la' : 'au'} ${GAMES[o.g].name}`, reward: 110 },
  combine: { text: 'Combine deux pouvoirs', reward: 120 },
  transfo: { text: 'Fais-le changer de stade', reward: 150 },
  machine: { text: (o) => `Utilise : ${byId(o.m).name}`, reward: 80 },
  orbs: { text: (o) => `Éclate ${o.n} anomalies`, reward: 70 },
  deprive: { text: 'Empêche-le de dormir cette nuit', reward: 120 },
  sleep: { text: 'Laisse-le dormir toute la nuit', reward: 100 },
};
const voice = (t, st) => (st === 5 ? t.toLowerCase().replace(/ /g, () => (Math.random() < 0.4 ? '… ' : ' ')) : st >= 6 ? pick(['· · ·', '…♡', '?', '♪', '· ♡ ·', '…']) : t);

export class Days {
  constructor(G) {
    this.G = G; this.speed = 1; this.asleep = false; this.nextEv = 20; this.lineT = 35; this.zT = 0; this.dreamT = 0; this.observe = 0; this.script = null; this.walkTo = null;
    const g = new THREE.Group(); const cush = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.28, 28), new THREE.MeshStandardMaterial({ color: 0xffb8d8, roughness: 0.9 })); cush.scale.z = 0.7; cush.position.y = 0.14; g.add(cush);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.16, 12, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })); rim.rotation.x = Math.PI / 2; rim.scale.y = 0.7; rim.position.y = 0.26; g.add(rim);
    g.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } }); g.position.z = -0.9; G.engine.scene.add(g); this.cushion = g;
  }
  get s() { return this.G.s; }
  get f() { return this.s.f; }
  get night() { return isNight(this.s.f); }
  get hour() { return hourOf(this.s.f); }
  place() { const box = this.G.sandbox.box; this.bedX = (box.l + box.r) / 2 - 0.55; this.cushion.position.x = this.bedX; }

  // ---------- Démarrage : bilan d'absence, objectifs, ambiance ----------
  boot(away) {
    const s = this.s; if (!s.obj.list.length || s.obj.day !== s.day) this.makeObjectives();
    this.G.world.setTime(s.f); this.G.audio.setNight?.(this.night ? 1 : 0); this.place();
    if (away > 600) this.awaySummary(away);
    this.G.ui.refresh();
  }
  awaySummary(sec) {
    const G = this.G, s = this.s; const r = G.machines.offline(sec); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    if (r.pts) G.addPts(r.pts, undefined, undefined, null, true);
    for (let i = 0; i < r.orbs; i++) { const am = G.machines.find('anomalies'); if (am) G.tw.at(1 + i * 0.6, () => G.machines.emitOrb(am, false)); }
    for (let i = 0; i < r.frags; i++) { const sy = G.machines.find('synthe'); if (sy) G.tw.at(1.3 + i * 0.6, () => G.props.spawnFrag(sy.x, 1.2, G.machines.lv('synthe') >= 3)); }
    const ev = [...r.events]; if (sec > 3600) ev.push(G.stage <= 2 ? 'Il t\'a attendu près de la fenêtre.' : G.stage <= 4 ? 'Il a rangé ses morceaux en cercle.' : 'Il n\'a pas bougé. Il regardait la porte.');
    for (const e of ev) this.remember('absence', e);
    G.ui.away({ time: h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`, pts: r.pts, orbs: r.orbs, frags: r.frags, events: ev.slice(0, 3), capped: sec / 3600 > 8 });
  }
  remember(k, text) { const mem = this.s.mem; mem.events.push({ d: this.s.day, k, text }); if (mem.events.length > 40) mem.events.shift(); }

  // ---------- Énergie ----------
  spend(n) { const s = this.s; if (s.energy < n) { this.G.ui.toast('Plus d\'énergie aujourd\'hui. Elle revient au matin.', 'energy'); this.G.audio.play('deny'); this.G.ui.energyShake(); return false; } s.energy -= n; this.G.ui.refresh(); this.G.dirty = true; return true; }

  // ---------- Objectifs du matin (3 au maximum) ----------
  makeObjectives() {
    const G = this.G, s = this.s; const cands = [];
    const add = (o) => cands.push(o); const owned = (id) => G.has(id);
    add({ k: 'disc' }); add({ k: 'combo', n: Math.min(8, 3 + Math.floor(s.day / 3)) }); add({ k: 'air', n: s.day < 4 ? 1.5 : 2 });
    if (s.day >= 2) { add({ k: 'night' }); add({ k: 'dream' }); }
    for (const g of Object.keys(GAMES)) if (owned(g)) { const base = { boxe: 600, baseball: 2500, basket: 400 }[g]; const rec = s.rec[g] || 0; add({ k: 'mini', g, n: Math.round(Math.max(base, rec * 0.75) / 50) * 50 }); }
    if (Object.values(s.potions).filter((q) => q > 0).length >= 2 || (Object.values(s.potions).some((q) => q > 0) && SHOP.some((i) => (i.cat === 'objet' || i.cat === 'machine') && s.placed[i.id]))) add({ k: 'combine' });
    if (G.stage < 6 && stageProgress(s.trauma) > 0.55) add({ k: 'transfo' });
    for (const m of Object.keys(MACHINES)) if (s.placed[m] && (m === 'chaise' || m === 'distorsion')) add({ k: 'machine', m });
    if (s.placed.anomalies) add({ k: 'orbs', n: 3 });
    if (s.day >= 4) add(Math.random() < 0.5 ? { k: 'deprive' } : { k: 'sleep' });
    const list = []; const order = s.day === 1 ? ['air', 'combo', 'night'] : null;
    if (order) for (const k of order) { const c = cands.find((o) => o.k === k); if (c) list.push(c); }
    while (list.length < 3 && cands.length) { const c = cands.splice((Math.random() * cands.length) | 0, 1)[0]; if (!list.some((o) => o.k === c.k)) list.push(c); }
    s.obj = { day: s.day, list: list.map((o) => ({ ...o, done: false, p: 0 })) }; this.G.ui.refresh();
  }
  objText(o) { const d = OBJ[o.k]; return typeof d.text === 'function' ? d.text(o) : d.text; }
  /** Notes envoyées par le jeu : objectifs et mémoire avancent ensemble. */
  note(kind, v) {
    const G = this.G, s = this.s, mem = s.mem;
    if (kind === 'throw') mem.throws++; if (kind === 'hit') mem.hits++; if (kind === 'poke') mem.pokes++; if (kind === 'catch') mem.catches++; if (kind === 'potion') mem.potions++; if (kind === 'mini') mem.minis++;
    if (kind === 'toy') mem.toys[v] = (mem.toys[v] || 0) + 1;
    for (const o of s.obj.list) {
      if (o.done) continue; let ok = false;
      if (o.k === 'disc' && kind === 'disc') ok = true;
      if (o.k === 'night' && kind === 'night') ok = true;
      if (o.k === 'dream' && kind === 'dream') ok = true;
      if (o.k === 'combo' && kind === 'combo' && v >= o.n) ok = true;
      if (o.k === 'air' && kind === 'air' && v >= o.n) ok = true;
      if (o.k === 'mini' && kind === 'mini' && v.id === o.g && v.score >= o.n) ok = true;
      if (o.k === 'combine' && kind === 'combine') ok = true;
      if (o.k === 'transfo' && kind === 'stage') ok = true;
      if (o.k === 'machine' && kind === 'machine' && v === o.m) ok = true;
      if (o.k === 'orbs' && kind === 'anomaly') { o.p++; ok = o.p >= o.n; }
      if (o.k === 'deprive' && kind === 'deprived') ok = true;
      if (o.k === 'sleep' && kind === 'rested') ok = true;
      if (ok) { o.done = true; const r = OBJ[o.k].reward; G.addPts(r, undefined, undefined, null, true); G.ui.toast(`<small>Objectif réussi</small> ${this.objText(o)} <b>+${r}</b>`, 'check', 'obj'); G.audio.play('objective'); G.haptic('soft'); G.ui.refresh(); }
    }
  }

  // ---------- Temps ----------
  toggleFast() { if (this.night) { this.skipNight(); return; } this.speed = this.speed > 1 ? 1 : FAST; this.G.ui.refresh(); this.G.audio.play(this.speed > 1 ? 'whoosh' : 'click'); }
  /** Dormir jusqu'au matin : fondu, la nuit passe. S'il dormait, c'est une bonne nuit. */
  skipNight() {
    const G = this.G; if (this.skipping) return; this.skipping = true; this.speed = 1; G.ui.fade(true); G.audio.play('nextday');
    if (!this.asleep && !G.cb.held) this.fallAsleep(true);
    G.tw.at(1.1, () => { const rest = Math.max(0, 1 - this.s.f); if (this.asleep) this.s.night.slept += rest; this.s.f = 0.999; this.update(0.05); this.skipping = false; G.tw.at(0.5, () => G.ui.fade(false)); });
  }
  update(rdt) {
    const G = this.G, s = this.s; if (G.mini || G.ui.blocking() || !G.started) return;
    const dt = rdt * this.speed; const was = s.f; s.f += dt / DAY_LEN; G.time2 = (G.time2 || 0) + dt;
    if (was < NIGHT_F && s.f >= NIGHT_F) this.nightfall();
    if (s.f >= 1) { s.f -= 1; this.morning(); }
    G.world.setTime(s.f); G.audio.setNight?.(clamp((hourOf(s.f) >= 20 || hourOf(s.f) < 6) ? 1 : 0));
    if (this.speed > 1 && this.night) this.speed = 1;
    this.creatureClock(rdt);
    // Événements de campagne programmés dans la journée
    const ev = dayInfo(s.day)?.event; if (ev && !s.events[`${ev}${s.day}`]) { const at = { reve: SLEEP_F + 0.03, bouge: 0.03, fragments: 0.3, portail: NIGHT_F + 0.05, finale: NIGHT_F + 0.04 }[ev]; if (s.f >= at && !G.transforming && !this.script) this.campaign(ev); }
    if (s.endless && !s.events[`endless${s.day}`] && s.day % 3 === 0 && s.f > 0.35 && !this.script) { s.events[`endless${s.day}`] = 1; this.campaign(pick(['bouge', 'fragments'])); }
    // Événements nocturnes
    if (this.night) { this.nextEv -= dt; if (this.nextEv <= 0) { this.nextEv = rand(16, 26); this.nightEvent(); } }
    // Paroles rares et contextuelles
    this.lineT -= dt; if (this.lineT <= 0) { this.lineT = rand(45, 80); this.ambient(); }
    if (this.script) this.script(rdt);
  }
  /** Le rythme de la créature : énergique le matin, endormie le soir, au lit la nuit. */
  creatureClock(dt) {
    const G = this.G, b = G.cb, c = G.creature, s = this.s; const h = this.hour; c.tired = clamp(s.mem.debt * 0.3 + (h >= 19 && h < 23 ? (h - 19) * 0.12 : 0) + (this.asleep ? 0 : 0));
    if (this.asleep) {
      s.night.slept += dt * this.speed / DAY_LEN; b.walk = 0; c.sleepT = 1; this.zT -= dt; if (this.zT <= 0) { this.zT = 1.3; G.ui.zzz(G.engine.toScreen(c.headWorld())); }
      this.observe = G.sandbox.ptr ? 0 : this.observe + dt;
      if (b.held || b.speed > 3) this.wake();
      if (!this.night && h >= 6) this.wake(true);
    } else { c.sleepT = 0; if (this.night && h >= 22 || (h < 6 && this.night)) this.tryBed(dt); }
  }
  tryBed(dt) {
    const G = this.G, b = G.cb; if (G.transforming || this.script || b.held || G.sandbox.flying || !b.ground) return; if ((this.woken || 0) > 0 && G.time < this.wokeUntil) return;
    if (Math.abs(b.x - this.bedX) > 0.25) { this.walkTo = this.bedX; return; }
    this.fallAsleep(); }
  fallAsleep(silent) { const G = this.G; this.asleep = true; this.walkTo = null; G.cb.walk = 0; G.creature.sleepT = 1; this.observe = 0; if (!silent) G.audio.play('sleep'); G.sandbox.ai.state = 'sleep'; G.ui.say(null); }
  wake(morning) {
    const G = this.G, s = this.s; if (!this.asleep) return; this.asleep = false; G.creature.sleepT = 0; G.ui.dream(null); G.sandbox.ai.state = 'wander'; G.sandbox.ai.t = 0;
    if (morning) { G.audio.play('wake'); G.creature.express({ happy: G.stage <= 2 ? 1 : 0, mouth: 0.8, arm: 1, squint: 0.5 }, 1.5); return; }
    s.night.woke++; this.woken = s.night.woke; this.wokeUntil = G.time + 9; G.creature.express({ eyeOpen: 0.55, brow: -0.6, mouth: 0.3, tears: s.night.woke >= 2 ? 0.6 : 0 }, 2.5);
    if (s.night.woke === 1) this.say(G.stage <= 2 ? 'Laisse-moi dormir…' : 'Pas maintenant…'); else if (s.night.woke === 3) { this.say('Je ne vais pas dormir, alors.'); s.night.deprived = true; G.discover('insomnie', 'Nuit blanche', 30); }
  }
  say(t, sec = 2.4) { const st = this.G.stage; const v = voice(t, st); if (v) this.G.ui.say(v, sec); }

  nightfall() { const G = this.G; this.nextEv = rand(10, 16); G.audio.play('night'); G.ui.toast(G.stage <= 2 ? 'La nuit tombe. Il bâille.' : 'La nuit tombe.', 'moon'); this.s.night = { slept: 0, woke: 0, seen: [], deprived: false }; }
  /** Nouveau jour : bilan de la nuit (mémoire), énergie, objectifs, campagne. */
  morning() {
    const G = this.G, s = this.s, mem = s.mem; const n = s.night; const rested = n.slept > 0.11 && !n.deprived;
    if (n.deprived || (n.slept < 0.04 && n.woke >= 1)) { mem.deprived++; mem.debt = Math.min(3, mem.debt + 1); G.addTrauma(12); this.note('deprived'); this.remember('nuit', 'Il n\'a pas dormi.'); }
    else if (rested) { mem.sleeps++; mem.debt = Math.max(0, mem.debt - 1); this.note('rested'); }
    if (this.asleep) this.wake(true);
    s.day++; if (s.day > 15 && !s.endless) { s.endless = true; }
    s.energy = energyMax(s.day) + (s.endless ? 0 : 0); s.free = 0; s.night = { slept: 0, woke: 0, seen: [], deprived: false }; this.woken = 0;
    this.makeObjectives(); const info = dayInfo(s.day);
    const fresh = s.day <= 15 ? info.unlock.map((id) => byId(id)?.name).filter(Boolean) : [];
    G.ui.banner(s.day <= 15 ? `Jour ${s.day}` : `Jour ${s.day} · Mode infini`, s.day <= 15 ? info.title : 'La chambre continue de changer.', 'day');
    G.tw.at(2.6, () => { if (fresh.length) { G.ui.toast(`Nouveau en boutique : ${fresh.join(', ')}`, 'bag'); G.ui.dot('shop', true); } });
    G.tw.at(3.6, () => this.say(n.deprived ? 'Je n\'ai pas dormi… Tu étais là.' : s.day <= 15 ? info.intro : 'Encore un matin.', 3));
    G.save(); G.ui.refresh();
  }

  // ---------- Événements nocturnes (secrets) ----------
  nightEvent(force) {
    const G = this.G, s = this.s; const needSleep = ['reve', 'cauchemar', 'somnambule']; const list = NIGHT_EVENTS.filter((e) => e.cond(G) && !s.night.seen.includes(e.id) && (!needSleep.includes(e.id) || this.asleep) && (e.id !== 'etoiles' || !this.asleep));
    if (!list.length && !force) return; const fresh = list.filter((e) => !s.disc[`nuit_${e.id}`]); const e = force ? NIGHT_EVENTS.find((x) => x.id === force) : pick(fresh.length && Math.random() < 0.7 ? fresh : list); if (!e) return;
    s.night.seen.push(e.id); this[`ev_${e.id}`]?.(e);
  }
  seen(e, pts = 35) { this.G.discover(`nuit_${e.id}`, e.name, pts); this.note('night', e.id); this.remember('nuit', e.name); }
  ev_reve(e) {
    const G = this.G, mem = this.s.mem; const icons = ['star', 'heart']; if (mem.toys.balle || G.s.placed.balle) icons.push('ball'); if (mem.throws > 20) icons.push('hand'); if (G.s.plays.boxe) icons.push('glove'); if (G.stage >= 3) icons.push('eye'); if (mem.debt > 0) icons.push('moon');
    this.observe = 0; G.ui.dream(icons.slice(-3), G.stage >= 4 || mem.debt > 1); let t = 0;
    const run = (dt) => { t += dt; if (!this.asleep) { G.ui.dream(null); this.script = null; return; } if (this.observe > 5 && !this.dreamDone) { this.dreamDone = true; this.seen(e, 40); this.note('dream'); this.s.mem.dreams++; } if (t > 8) { G.ui.dream(null); this.script = null; this.dreamDone = false; } };
    this.script = run;
  }
  ev_etoiles(e) { const G = this.G, box = G.sandbox.box; for (let i = 0; i < 26; i++) G.engine.particles.emit({ x: rand(box.l + 0.5, box.r - 0.5), y: box.top - rand(0.3, 1.4), z: -2, shape: 'star', color: 0xfff2b0, s: rand(0.15, 0.3), life: 7, fade: 0.8, a: 0.9 }); G.creature.lookAt.set(0, 1); G.creature.express({ eyeOpen: 1.2, mouth: 0.2 }, 5); this.say('Un… deux… trois…'); this.seen(e); }
  ev_boite(e) { const G = this.G; G.audio.play('lullaby'); for (let i = 0; i < 10; i++) G.tw.at(i * 0.35, () => G.engine.particles.burst(new THREE.Vector3(3.8, 3.8, -4.4), 1, { shape: 'note', color: [0xff8fb8, 0x9fd8ff, 0xffd36b], speed: 0.4, up: 0.8, life: 2, size: 0.35, additive: false })); this.seen(e); }
  ev_somnambule(e) { const G = this.G, b = G.cb; const box = G.sandbox.box; this.asleep = false; G.creature.sleepT = 0; G.creature.express({ eyeOpen: 0, mouth: 0 }, 9); this.walkTo = box.r - 1; let t = 0; this.script = (dt) => { t += dt; G.creature.e.eyeOpen = 0; if (t > 7 || b.held) { this.walkTo = null; this.script = null; if (!b.held) this.walkTo = this.bedX; } }; this.seen(e); }
  ev_jouets(e) { const G = this.G; const toys = G.props.list.filter((p) => p.body && (p.kind === 'balle' || p.kind === 'cube')); for (let i = 0; i < 6; i++) G.tw.at(i * 0.5, () => { for (const p of toys) { p.body.vx += Math.sign(G.cb.x - p.body.x) * 2.2; p.body.vy += 1.2; } G.audio.play('creak'); }); this.seen(e); }
  ev_lune(e) { this.G.world.wink = 1.2; this.G.audio.play('chime'); this.seen(e); }
  ev_ombre(e) {
    const G = this.G; if (!this.shadowSpr) { const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d'); g.fillStyle = 'rgba(40,20,70,0.85)'; g.beginPath(); g.ellipse(64, 70, 46, 40, 0, 0, Math.PI * 2); g.ellipse(64, 125, 34, 32, 0, 0, Math.PI * 2); g.ellipse(32, 30, 12, 24, -0.4, 0, Math.PI * 2); g.ellipse(96, 30, 12, 24, 0.4, 0, Math.PI * 2); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.shadowSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false })); this.shadowSpr.scale.set(1.6, 2, 1); G.engine.scene.add(this.shadowSpr); }
    const sp = this.shadowSpr; const x0 = G.cb.x + 1.6; let t = 0; sp.position.set(x0, 1.3, -4.85); G.audio.whisper?.(3, 0.05);
    this.script = (dt) => { t += dt; sp.material.opacity = Math.min(0.75, t * 0.6) * (t > 5 ? Math.max(0, 1 - (t - 5)) : 1); sp.position.x = x0 + Math.sin(t * 0.8) * 1.2; sp.material.rotation = Math.sin(t * 3) * 0.12; G.creature.lookAt.set(clamp((sp.position.x - G.cb.x) / 3, -1, 1), 0.2); if (t > 6) { sp.material.opacity = 0; this.script = null; } }; this.seen(e);
  }
  ev_lucioles(e) { const G = this.G, b = G.cb; for (let i = 0; i < 18; i++) { const a0 = rand(6.28), r = rand(1, 1.8), y0 = rand(0.6, 2.4); G.engine.particles.emit({ shape: 'sparkle', color: [0xfff2b0, 0xffb0e0, 0x9fd8ff][i % 3], s: 0.22, life: 6, fade: 0.7, a: 1, x: b.x, y: y0, z: 0, update: (q, dt) => { const a = a0 + q.age * 1.2; q.x = b.x + Math.cos(a) * r; q.z = Math.sin(a) * r * 0.5; q.y = y0 + Math.sin(q.age * 2 + a0) * 0.3; } }); } G.audio.play('chime'); this.seen(e); }
  ev_cauchemar(e) { const G = this.G; this.asleep = false; G.creature.sleepT = 0; G.creature.express({ eyeOpen: 1.35, pupil: 0.4, mouth: 0.6, tears: 1, brow: -1 }, 3); G.creature.shiver = 1; G.tw.at(2, () => (G.creature.shiver = 0)); G.audio.voice('scared', 3); G.addTrauma(6); this.wokeUntil = G.time + 8; this.say('J\'ai fait un cauchemar…'); this.seen(e, 40); }
  ev_visiteur(e) { const G = this.G; const pm = G.machines.find('portail'); if (!pm) return; const p = pm.u.a.g.position; G.tw.at(0.4, () => { if (Math.random() < 0.5) { const am = { x: p.x + 0.6, y: p.y - 0.6 }; G.machines.emitOrb(am, Math.random() < 0.3); } else G.props.spawnFrag(p.x + 0.6, p.y, true); }); G.audio.play('portal'); this.seen(e); }

  // ---------- Paroles : rares, courtes, contextuelles ----------
  ambient() {
    const G = this.G, s = this.s, mem = s.mem, st = G.stage, h = this.hour; if (this.asleep) { if (st >= 3 && Math.random() < 0.3) this.say('mmh… pas encore…', 2); return; }
    if (G.sandbox.flying || G.cb.held || G.transforming) return;
    const L = [];
    if (h < 9) L.push(['matin', ['Bonjour ! On joue ?', 'Bonjour…', 'J\'ai mal dormi.', 'Il me manque des morceaux ce matin.', '…matin ?', '·☀·'][st - 1]]);
    if (s.day >= 3 && st <= 4) L.push(['premier', 'Tu te souviens de notre premier jour ?']);
    if (st >= 3) L.push(['chambre', 'Je ne reconnais plus ma chambre…']);
    if (st >= 2) L.push(['avant', 'J\'aimerais que tout redevienne comme avant.']);
    if (s.events.lastStageDay === s.day) L.push(['change', 'Je crois que quelque chose a encore changé.']);
    if (mem.throws >= 50) L.push(['compte', `Tu m'as lancé ${mem.throws} fois. J'ai compté.`]);
    if (mem.debt > 0) L.push(['dette', 'Je n\'ai pas dormi… Tu étais là.']);
    if (mem.sleeps >= 2 && st <= 2) L.push(['revetoi', 'J\'ai rêvé de toi.']);
    const fav = Object.entries(mem.toys).sort((a, b) => b[1] - a[1])[0]; if (fav && fav[1] > 6 && G.props.find(fav[0])) L.push(['jouet', `On joue avec ${byId(fav[0])?.name.toLowerCase().startsWith('balle') ? 'la balle' : 'le ' + byId(fav[0])?.name.toLowerCase()} ?`]);
    if (h >= 18 && h < 20.5) L.push(['soir', 'Il fait sombre… tu restes ?']);
    if (this.night && !this.asleep) L.push(['nuit', 'Je ne veux pas dormir… quand je dors, ça change.']);
    if (s.events.portalSaved === true) L.push(['retenu', 'Tu m\'as retenu. Merci.']); if (s.events.portalSaved === false) L.push(['autre', 'J\'ai vu l\'autre côté.']);
    const fresh = L.filter(([k]) => mem.lastLine[k] !== s.day); if (!fresh.length || Math.random() < 0.35) { this.silent(); return; } const [k, t] = pick(fresh); mem.lastLine[k] = s.day; this.say(t, 3);
  }
  /** Plutôt qu'un texte : un regard, un soupir, un geste. */
  silent() { const G = this.G, c = G.creature; const r = Math.random(); if (r < 0.35) { c.lookAt.set(0, 0); c.express({ eyeOpen: 1.1, smile: 0.2 }, 3); } else if (r < 0.6) { c.express({ eyeOpen: 0.7, mouth: 0.15, brow: -0.3 }, 1.6); c.kick(4); G.audio.play('breath'); } else if (r < 0.8) { c.sitT = 1; G.tw.at(rand(3, 6), () => (c.sitT = 0)); } else { c.express({ cover: 1, eyeOpen: 0.8 }, 2.2); } }

  // ---------- Campagne : un événement majeur tous les trois jours ----------
  campaign(ev) {
    const G = this.G, s = this.s, b = G.cb, c = G.creature; s.events[`${ev}${s.day}`] = 1; const info = dayInfo(s.day); const min = info?.minStage;
    const reach = () => { if (min && G.stage < min) { G.addTrauma(STAGES[min - 1].trauma - s.trauma + 1); } };
    if (ev === 'reve') { if (!this.asleep) this.fallAsleep(); G.ui.banner('Le premier rêve', 'Ne le réveille pas. Regarde.', 'event'); G.tw.at(2, () => this.nightEvent('reve')); G.tw.at(10, reach); }
    if (ev === 'bouge') { for (const p of G.props.list) if (p.body) { p.body.x = rand(G.sandbox.box.l + 0.5, G.sandbox.box.r - 0.5); p.body.y = rand(1, 3); } b.x = G.sandbox.box.r - b.r - 0.05; c.lookAt.set(1, 0.3); c.sitT = 1; G.tw.at(5, () => (c.sitT = 0)); G.ui.banner('La chambre a bougé', 'Il est resté face au mur toute la nuit.', 'event'); G.audio.play('creak'); G.tw.at(3, reach); }
    if (ev === 'fragments') { c.shiver = 1.2; G.audio.play('crack'); G.ui.banner('Fragments', 'Il tient à peine ensemble.', 'event'); G.tw.at(2, () => { c.shiver = 0; reach(); }); }
    if (ev === 'finale') { G.ui.banner('Le dernier matin', 'Il veut te dire quelque chose.', 'event'); this.walkTo = (G.sandbox.box.l + G.sandbox.box.r) / 2; G.tw.at(3, () => { c.lookAt.set(0, 0); this.say('Tu restes avec moi ?', 3.5); }); G.tw.at(7, reach); G.tw.at(11, () => { s.endless = true; G.discover('finale', 'Fin de la campagne', 200); G.ui.banner('Mode infini débloqué', 'Les jours continuent. Lui aussi.', 'event'); }); }
    if (ev === 'portail') this.portalEvent(reach);
  }
  /** Jour 12 : un portail s'ouvre dans la fenêtre et l'aspire. Il faut le retenir du doigt. */
  portalEvent(reach) {
    const G = this.G, b = G.cb, E = G.engine; const P = new THREE.Vector3(0, 4.4, -2); const tex = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, '#c9a8ff'); gr.addColorStop(1, 'rgba(90,40,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c; })());
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 })); spr.position.copy(P); E.scene.add(spr);
    G.ui.banner('Le portail s\'ouvre', 'Retiens-le du doigt !', 'event'); G.audio.play('portal'); let t = 0, held = 0; const force = (o, h) => { if (o !== b || o.held) return; o.grav = 0.2; o.vx += (P.x - o.x) * 2.2 * h; o.vy += (P.y - o.y) * 2.2 * h; }; G.physics.forces.push(force);
    this.script = (dt) => { t += dt; spr.material.opacity = Math.min(1, t); spr.scale.setScalar(3 + Math.sin(t * 4) * 0.3); spr.material.rotation += dt; if (b.held) held += dt; G.creature.express({ eyeOpen: 1.35, mouth: 0.7, tears: 1, arm: 1 }, 0.3); if (Math.random() < dt * 20) E.particles.burst(P, 1, { shape: 'sparkle', color: 0xc9a8ff, speed: 2, life: 0.6, size: 0.2 });
      const end = (saved) => { this.script = null; G.physics.forces = G.physics.forces.filter((f) => f !== force); b.grav = 1; E.scene.remove(spr); this.s.events.portalSaved = saved; reach(); };
      if (held > 3) { end(true); G.ui.banner('Tu l\'as retenu', 'Il s\'accroche encore un peu à toi.', 'event'); this.say('Ne me lâche pas.', 3); }
      else if (t > 11 || Math.hypot(b.x - P.x, b.y - P.y) < 0.6) { G.creature.root.visible = false; b.ghost = true; b.x = P.x; b.y = P.y; G.audio.play('whoosh'); G.physics.forces = G.physics.forces.filter((f) => f !== force); this.script = null; G.tw.at(4, () => { G.creature.root.visible = true; b.ghost = false; b.vy = -2; E.flash(0xc9a8ff, 0.6); end(false); this.say('J\'ai vu l\'autre côté.', 3); }); } };
  }
}
