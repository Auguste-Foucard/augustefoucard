// Règles : points d'anomalie, paliers, pouvoirs (achat, amélioration, charges), découvertes, combinaisons,
// objectifs, journées et effets différés, mémoire de la créature, et passage au Néant (esprits).
import { THREE } from './engine.js';
import { clamp, rand, pick, chance, fill } from './util.js';
import { LEVELS, levelOf, levelPos, levelProgress, POWERS, powerById, FAMILIES, upCost, powerPts, MAX_UP, comboFor, COMBOS, ROOMS, chargesFor, SPIRITS, TRANSMUTE_COST, PACE } from './data.js';
import { dayDef, OBJ, objReward, line, memoryLine, DAY_DREAD, metaLine } from './story.js';
import { ANIMS, comboFx } from './powers.js';
import { freshToday, save } from './state.js';
import { haptic } from './haptics.js';

export class Game {
  constructor(G) { this.G = G; this.busy = 0; this.talkT = 6; this.anomT = 9; this.passiveAcc = 0; this.lastLevel = levelOf(G.s.xp); }
  get s() { return this.G.s; } get L() { return levelOf(this.s.xp); } get lp() { return levelPos(this.s.xp); }
  famName(id) { return FAMILIES.find((f) => f.id === id).name; }
  owned(id) { return this.s.owned[id] !== undefined; }
  available(p) { return this.L >= p.lvl; }
  charges() { const t = this.s.today; if (t.charges === null) t.charges = chargesFor(this.L); return t.charges; }

  // ---------- Dialogues (fréquence naturelle : pas après chaque action) ----------
  say(text, mood) { if (!text) return; const t = this.s.today.cursed && chance(0.4) ? text.replace(/[aeiouéè]/g, (m) => (chance(0.4) ? '…' : m)) : text; this.G.ui.say(t, mood || (this.L >= 5 ? 'creepy' : 'neutral')); this.talkT = rand(14, 26); }
  maybeSay(ctx, sub, p = 0.35) { if (this.talkT > 4 && !chance(p * 0.4)) return; if (!chance(p)) return; this.say(line(ctx, this.L, sub)); }

  // ---------- Points ----------
  /** Les points jaillissent du point 3D et volent vers le compteur. */
  award(n, pos, label) {
    n = Math.round(n * (this.s.cycle > 1 ? 1 + (this.s.cycle - 1) * 0.5 : 1)); if (n <= 0) return; const s = this.s; const ui = this.G.ui;
    const sp = pos ? this.G.engine.toScreen(pos) : { x: innerWidth / 2, y: innerHeight / 2 }; ui.flyPoints(n, sp.x, sp.y, label);
    s.xp += n; s.pts += n; this.checkLevel(); save(s);
  }
  checkLevel() {
    const L = this.L; if (L <= this.lastLevel) return; const from = this.lastLevel; this.lastLevel = L; this.s.maxLevel = Math.max(this.s.maxLevel, L);
    this.s.today.charges = (this.s.today.charges ?? chargesFor(from)) + (chargesFor(L) - chargesFor(from));
    setTimeout(() => this.levelUp(L), 900);
  }
  levelUp(L) {
    const G = this.G; const d = LEVELS[L - 1]; this.journal('level', `Palier ${L} — ${d.name}. ${d.news}`);
    // Chaque palier a sa propre scène d'horreur ; la carte n'apparaît qu'après, et la transformation visible arrive au sommet de la scène.
    G.dread.tierEvent(L, () => { this.refreshLook(true); G.cre.kick(-8); G.cre.jump(1); }, () => {
      G.audio.play('levelup'); G.audio.duck(0.15, 0.5); setTimeout(() => G.audio.duck(1, 3), 3500); G.engine.flash(L >= 5 ? 0x1a0028 : 0xffffff, 0.7); haptic('strong');
      G.ui.levelUp(L, d.name, d.news, () => { this.refreshLook(true); if (L === 7 && !this.s.neant) this.neant(); else setTimeout(() => this.say(line('level', L, String(L)) || line('level', L), 'creepy'), 600); });
    });
  }
  refreshLook(anim) { const G = this.G, s = this.s; const lp = this.lp; G.audio.setLevel(lp); G.cre.setLook(lp, s.hue); G.cre.setFeatures(s.features, anim); G.cre.cracks = s.cracks; G.cre.sigil = s.sigil; G.world.setLevel(lp, s); const dl = G.dread ? G.dread.lp : lp; const cn = dl >= 6.5 ? 3 : dl >= 5.9 ? 2 : dl >= 5.1 ? 1 : 0; if (cn > G.ui.crackN) G.ui.setCracks(cn); G.ui.render(); }
  journal(kind, text) { this.s.journal.push({ day: this.s.day, kind, text }); if (this.s.journal.length > 400) this.s.journal.shift(); }

  // ---------- Pouvoirs ----------
  buy(id) {
    const p = powerById(id); const s = this.s; if (!this.available(p)) return false;
    if (!this.owned(id)) { if (s.pts < p.cost) return false; s.pts -= p.cost; s.owned[id] = 0; this.journal('buy', `Pouvoir acquis : ${p.name}.`); }
    else { const up = s.owned[id]; if (up >= MAX_UP) return false; const c = upCost(p, up); if (s.pts < c) return false; s.pts -= c; s.owned[id] = up + 1; s.today.ups++; this.journal('buy', `${p.name} — puissance ${up + 2}.`); this.checkObjective(); }
    this.G.audio.play('buy'); haptic('strong'); save(s); this.G.ui.render(); return true;
  }
  use(id, opts = {}) {
    const G = this.G, s = this.s, p = powerById(id); if (!this.owned(id) || G.ui.blocking()) return;
    if (this.busy > 0) { G.audio.play('deny'); G.cre.kick(1.5); return; }
    if (this.charges() <= 0) { G.ui.toast('Plus d\'énergie occulte aujourd\'hui. Passe à la journée suivante.', 'moon'); G.audio.play('deny'); G.ui.pulseNext(); return; }
    const ch = clamp(opts.charge ?? 0); const perfect = ch >= 0.98; const now = performance.now() / 1000;
    this.chain = this.chainAt && now - this.chainAt < 18 ? this.chain + 1 : 1; this.chainAt = now; const cm = 1 + 0.1 * Math.min(this.chain - 1, 5);
    this.cur = { ch, perfect, chain: this.chain, mult: (1 + 0.35 * ch + (perfect ? 0.15 : 0)) * cm }; if (this.chain > 1) G.ui.chain(this.chain, cm);
    G.dread.plead();
    s.today.charges--; const up = s.owned[id]; const k = 1 + up * 0.35;
    let impacted = false;
    G.impact = () => { if (impacted) return; impacted = true; this.onImpact(p, up); };
    const dur = ANIMS[id](G, k); this.busy = dur; G.ui.busy(dur); G.ui.render();
    setTimeout(() => G.impact(), (dur - 0.2) * 1000); // filet de sécurité
  }
  onImpact(p, up) {
    const G = this.G, s = this.s, t = s.today; const pos = G.cre.root.position.clone().add(new THREE.Vector3(0, 2.2, 0)); const first = !s.discovered[p.id];
    // Effets persistants / différés
    switch (p.id) {
      case 'potion': s.hue = (s.hue + 42) % 360; break;
      case 'cristal': s.later.push({ day: s.day + 1, id: 'cristal', n: 1 + up }); break;
      case 'transmut': s.gilded = s.day + 1; break;
      case 'murmure': t.cursed = true; break;
      case 'sceau': s.later.push({ day: s.day + 2, id: 'sceau' }); s.sigil = Math.max(s.sigil, 0.25); break;
      case 'malefice': s.wallEyes = true; if (!s.features.includes('malefice')) s.features.push('malefice'); break;
      case 'avaleur': s.starsGone = Math.min(15, s.starsGone + 1 + up); break;
      case 'cornes': case 'oeil': case 'ailes': case 'queues': if (!s.features.includes(p.id)) s.features.push(p.id); break;
      case 'felure': s.cracks = Math.min(4, s.cracks + 1); break;
      case 'effondrement': s.crumble = (s.crumble || 0) + 1; break;
    }
    if (first) { s.discovered[p.id] = s.day; t.newPowers++; if (!s.mem.first) s.mem.first = p.name.toLowerCase(); this.journal('discover', `Découverte : ${p.name}. ${p.desc}`); G.ui.discovery(p.name, this.famName(p.fam)); }
    s.mem.uses[p.id] = (s.mem.uses[p.id] || 0) + 1; t.uses++; t.fams[p.fam] = (t.fams[p.fam] || 0) + 1;
    let pts = powerPts(p, up); if (first) pts *= 2; pts *= this.cur?.mult ?? 1; this.chainAt = performance.now() / 1000; const perfect = this.cur?.perfect; if (perfect) { G.audio.play('perfect'); G.engine.flash(0xffe36b, 0.25); }
    this.award(pts, pos, first ? 'Découverte !' : perfect ? 'Parfait ×1,5' : null);
    // Combinaison avec un pouvoir déjà utilisé aujourd'hui
    for (const other of t.used) { const c = comboFor(other, p.id); if (c && !t.usedCombos?.includes(c.id)) { (t.usedCombos ||= []).push(c.id); const firstC = !s.combos[c.id]; s.combos[c.id] = s.combos[c.id] || s.day; t.combos++; setTimeout(() => { comboFx(G); G.ui.combo(c.name, firstC); this.award((powerPts(powerById(c.a), s.owned[c.a] || 0) + powerPts(p, up)) * (firstC ? 2.5 : 1.2), pos, firstC ? 'Combinaison !' : 'Combo'); if (firstC) this.journal('combo', `Combinaison découverte : ${c.name}.`); this.maybeSay('combo', null, 0.8); }, 700); break; } }
    t.used.push(p.id); this.refreshLook(true); this.checkObjective();
    setTimeout(() => { if (chance(0.5)) this.maybeSay('fam', p.fam, 0.7); else this.maybeSay('power', null, 0.5); }, 900);
    save(s);
  }

  // ---------- Créature, objets, anomalies ----------
  touchCreature(rub) {
    const G = this.G, s = this.s; const cre = G.cre; s.mem.touches++; s.today.touches += rub ? 0 : 0;
    if (rub) { cre.express({ happy: this.L < 5 ? 1 : 0, smile: 1, blush: 1, eyeOpen: this.L < 5 ? 1 : 1.2 }, 0.6); G.engine.particles.burst(cre.headWorld().clone().add(new THREE.Vector3(rand(-0.5, 0.5), 0, 0.5)), 1, { shape: 'heart', color: this.L >= 5 ? 0x8a3aa8 : 0xff8fb4, speed: 0.4, up: 1, life: 1.2, size: 0.3, additive: false }); if (chance(0.3)) G.audio.play('pet'); cre.kick(1); cre.earL.kick(-2); cre.earR.kick(2); return; }
    cre.kick(5); cre.jump(0.35); G.audio.play('touch'); haptic('soft'); cre.express(this.L >= 5 ? { eyeOpen: 1.2, pupil: 0.5, smile: 1.1, mouth: 0.1 } : { happy: 1, smile: 1, mouth: 0.5, blush: 1 }, 0.8);
    G.engine.particles.burst(cre.headWorld(), 8, { shape: 'sparkle', color: 0xffffff, speed: 1.6, life: 0.6, size: 0.2 });
    s.today.tapN = (s.today.tapN || 0) + 1; if (s.today.tapN <= 40) this.award(Math.max(1, Math.round((1 + this.L * this.L * 1.5) * PACE)), cre.headWorld());
    G.dread.tapReact(); this.maybeSay('touch', null, 0.25);
  }
  touchProp(prop) {
    const G = this.G, s = this.s; G.world.tapProp(prop, G.engine.particles, G.audio); s.today.touches++; haptic('soft'); this.checkObjective();
    const key = prop.userData.name; s.today.propPts = s.today.propPts || {}; const n = (s.today.propPts[key] = (s.today.propPts[key] || 0) + 1);
    if (n <= 3) this.award(Math.ceil((2 + this.L * 2) / n), prop.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.5, 0)));
    G.cre.lookAt.set(clamp(prop.position.x / 4, -1, 1), 0.1); this.maybeSay('prop', null, 0.2);
  }
  absorb(a) {
    const G = this.G, s = this.s; const pos = a.g.getWorldPosition(new THREE.Vector3()); G.world.removeAnomaly(a); G.audio.play('absorb'); haptic('strong'); G.engine.shake(4);
    G.engine.particles.burst(pos, 30, { shape: 'shard', color: [0xb06cff, 0x2a1640, 0xffffff], speed: 4, life: 0.9, size: 0.22 });
    const L = this.L; const gap = (LEVELS[L] ? LEVELS[L].min : LEVELS[L - 1].min * 2) - LEVELS[L - 1].min; this.award(Math.max(4, gap * 0.012 * PACE) * (a.gold ? 5 : 1), pos, a.gold ? 'Anomalie dorée !' : null);
    s.today.anoms++; s.anomTotal = (s.anomTotal || 0) + 1; if (s.anomTotal === 1) this.journal('discover', 'Première anomalie absorbée : un éclat froid qui bourdonne.'); this.checkObjective(); this.maybeSay('anom', null, 0.4);
  }
  goRoom(id) {
    const G = this.G, s = this.s; const r = ROOMS.find((x) => x.id === id); if (!r || this.L < r.lvl || this.busy > 0) { if (r && this.L < r.lvl) G.ui.toast(`${r.name} : palier ${r.lvl} requis.`, 'lock'); return; }
    if (s.room === id) return; s.room = id; s.today.rooms[id] = true; if (!s.roomsSeen[id]) { s.roomsSeen[id] = s.day; this.journal('discover', `Nouvelle pièce : ${r.name}.`); }
    G.ui.roomTransition(() => { G.world.show(id); for (const a of [...G.world.anoms]) G.world.removeAnomaly(a); G.cre.pos.set(0, 0, 0); G.cre.jump(0.5); this.refreshLook(false); setTimeout(() => this.maybeSay('room', id, 0.7), 500); });
    this.checkObjective(); save(s);
  }

  // ---------- Objectifs ----------
  objective() { return dayDef(this.s.day).obj; }
  objText() { const o = this.objective(); return OBJ[o.type](o.n || 1, o.fam ? this.famName(o.fam) : ROOMS.find((r) => r.id === o.room)?.name); }
  objProgress() { const o = this.objective(), t = this.s.today; switch (o.type) { case 'use': return [t.uses, o.n]; case 'fam': return [t.fams[o.fam] ? 1 : 0, 1]; case 'new': return [t.newPowers, 1]; case 'combo': return [t.combos, 1]; case 'anom': return [t.anoms, o.n]; case 'up': return [t.ups, 1]; case 'touch': return [t.touches, o.n]; case 'room': return [t.rooms[o.room] || this.s.room === o.room ? 1 : 0, 1]; } return [0, 1]; }
  checkObjective() {
    const t = this.s.today; if (t.objDone) return this.G.ui.objective(); const [a, b] = this.objProgress(); this.G.ui.objective();
    if (a >= b) { t.objDone = true; const r = Math.round(objReward(this.s.day) * PACE); this.G.audio.play('objective'); haptic('strong'); this.G.ui.banner('Objectif accompli', this.objText(), 'gold'); setTimeout(() => this.award(r, null, 'Objectif'), 400); this.journal('objective', `Objectif accompli : ${this.objText().toLowerCase()}.`); }
  }

  // ---------- Journées ----------
  nextDay() {
    const G = this.G, s = this.s, t = s.today; if (this.busy > 0 || G.ui.blocking()) return;
    this.say(line('night', this.L)); G.audio.play('nextday');
    const summary = { day: s.day, uses: t.uses, combos: t.combos, anoms: t.anoms, obj: this.objText(), objDone: t.objDone, gained: s.xp - (s.dayStartXp ?? s.xp) };
    G.ui.summary(summary, () => {
      s.mem.yesterday = t.used.slice(); s.day++; s.today = freshToday(); if (s.gilded && s.gilded < s.day) s.gilded = false;
      // Effets différés
      const due = s.later.filter((l) => l.day <= s.day); s.later = s.later.filter((l) => l.day > s.day); const notes = [];
      for (const l of due) { if (l.id === 'cristal') { s.crystals = Math.min(10, s.crystals + l.n); notes.push('Des cristaux ont poussé pendant la nuit.'); } if (l.id === 'sceau') { s.sigil = 1; notes.push('Le sceau de lune s\'est allumé sur son front. Il brille dans le noir.'); } }
      // Transformations : chaque trait rapporte un peu chaque matin
      const passive = s.features.length * 5 * Math.pow(1.5, this.L - 1) * PACE;
      s.dayStartXp = s.xp; this.refreshLook(true); this.startDay(notes, passive);
    });
  }
  startDay(notes = [], passive = 0) {
    const G = this.G, s = this.s; const d = dayDef(s.day); s.today.charges = chargesFor(this.L); s.today.introSeen = true; s.dayStartXp ??= s.xp;
    if (s.neant) this.spawnDailySpirit();
    G.ui.dayIntro({ day: s.day, title: d.t, text: d.text(s, this.L) + (this.L >= 3 ? ' ' + pick(DAY_DREAD[Math.min(6, this.L)] || ['']) : ''), notes, objective: this.objText(), level: LEVELS[this.L - 1].name }, () => {
      if (passive > 0) setTimeout(() => this.award(passive, G.cre.headWorld(), 'Transformations'), 500);
      G.audio.play('day'); G.cre.jump(0.6); setTimeout(() => this.say(s.neant ? line('greet', 7) : (d.greet || line('greet', this.L))), 600);
    });
    G.ui.render(); save(s, true);
  }

  // ---------- Néant ----------
  neant() {
    const G = this.G, s = this.s; s.neant = true; this.journal('level', 'Il s\'est fragmenté en esprits lumineux.'); const { TW, engine, audio, cre } = G;
    G.ui.cine(true); audio.duck(0, 1);
    cre.express({ eyeOpen: 1.25, pupil: 0.5, smile: 0.2 }, 6); TW.run(3, (q) => { cre.shiver = q; cre.glow = q * 2; cre.glowColor.set(0xffffff); engine.fx.wave = q * 3; engine.fx.chroma = q * 4; engine.shake(q * 8); });
    TW.at(1, () => G.ui.cineText('Il tremble. La lumière veut sortir.'));
    TW.at(3, () => { audio.play('shatterBig'); engine.flash(0xffffff, 1); haptic('strong'); cre.root.visible = false; cre.shiver = 0; engine.fx.wave = 0; engine.fx.chroma = 0; G.spirits.burstFrom(cre.root.position.clone().add(new THREE.Vector3(0, 1.4, 0))); G.ui.cineText('Il n\'y a plus de lui. Il y a cinq lumières qui se souviennent de toi.'); });
    TW.at(7.5, () => { G.ui.cine(false); audio.duck(1, 2); G.ui.render(); G.ui.hint('Glisse un esprit sur un autre pour les fusionner. Touche-en un pour le transmuter.', 7000); save(s, true); });
  }
  spawnDailySpirit() { const G = this.G; if (G.spirits.list.length >= 12) return; const k = pick(['joie', 'peur', 'colere', 'tendresse', 'memoire']); const sp = G.spirits.make(k, rand(-3, 3), rand(-2, 1)); sp.born = 1; sp.vel.y = 3; G.spirits.save(); }
  onFusion(kind, a, b, pos) {
    const s = this.s; const first = !s.fusions[kind]; s.fusions[kind] = s.fusions[kind] || s.day; const d = SPIRITS[kind];
    this.award((d.rate || 10) * (first ? 30 : 8), pos, first ? 'Fusion inédite !' : 'Fusion'); if (first) { this.journal('spirit', `Fusion : ${SPIRITS[a].name} + ${SPIRITS[b].name} → ${d.name}.`); this.G.ui.discovery(d.name, 'Esprit'); }
    this.G.ui.say(pick(['« ' + line('spirit', 7, kind) + ' »']), 'neutral', this.G.engine.toScreen(pos)); this.G.ui.render();
    if (kind === 'coeur') setTimeout(() => this.G.ui.heartFound(() => this.recompose()), 1800);
  }
  transmuteSelected() { const G = this.G, s = this.s; const sp = G.spirits.selected; if (!sp) return; const cost = Math.round(TRANSMUTE_COST * Math.pow(1.5, s.cycle - 1)); if (s.pts < cost) { G.ui.toast(`Il faut ${cost} points d'anomalie.`, 'frag'); G.audio.play('deny'); return; } if (G.spirits.transmute(sp)) { s.pts -= cost; G.ui.render(); save(s); } }
  /** Le Cœur originel permet de recomposer la créature : nouveau cycle, points multipliés. */
  recompose() {
    const G = this.G, s = this.s; G.meta.cycles = (G.meta.cycles || 0) + 1; G.saveMeta();
    const keep = { journal: s.journal, combos: s.combos, fusions: s.fusions, cycle: s.cycle + 1 }; G.newGame(keep);
  }

  update(dt) {
    const G = this.G, s = this.s; this.busy = Math.max(0, this.busy - dt);
    // Anomalies
    if (this.L >= 2 && !s.neant && !G.ui.blocking()) { this.anomT -= dt; if (this.anomT <= 0) { this.anomT = rand(11, 20); if (G.world.anoms.filter((a) => a.room === s.room).length < 3) { G.world.spawnAnomaly(); G.audio.play('anomaly'); } } }
    // Revenu passif des esprits
    if (s.neant && G.spirits.list.length) { this.passiveAcc += dt * G.spirits.rate() * (1 + (s.cycle - 1) * 0.5); if (this.passiveAcc >= 1) { const n = Math.floor(this.passiveAcc); this.passiveAcc -= n; s.xp += n; s.pts += n; G.ui.tickPoints(); } }
    // Répliques spontanées
    if (!G.ui.blocking() && this.busy <= 0) { this.talkT -= dt; if (this.talkT <= 0) { this.talkT = rand(16, 30); if (s.neant) { const sp = pick(G.spirits.list); if (sp) G.ui.say(line('spirit', 7, sp.kind), 'neutral', G.engine.toScreen(sp.g.position.clone().add(new THREE.Vector3(0, 0.6, 0)))); } else { const m = chance(0.35) ? memoryLine(s, this.L) : null; this.say(m || line('idle', this.L)); } } }
  }
}
