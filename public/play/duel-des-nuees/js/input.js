// Commandes : clavier (deux joueurs), manettes, écran tactile. Toutes produisent le même format.
import { clamp } from './util.js';

export const ACTIONS = ['basic', 's1', 's2', 's3', 'dash', 'ult'];

export const KEYMAPS = {
  p1: {
    up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
    basic: ['KeyJ'], s1: ['KeyK'], s2: ['KeyL'], s3: ['KeyU'], ult: ['KeyI'], dash: ['Space', 'ShiftLeft'],
  },
  p1solo: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'] },
  p2: {
    up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
    basic: ['Numpad1', 'Period'], s1: ['Numpad2', 'Slash'], s2: ['Numpad3', 'Semicolon'], s3: ['Numpad4', 'Quote'], ult: ['Numpad5', 'BracketLeft'], dash: ['Numpad0', 'ShiftRight', 'ControlRight'],
  },
};

// Libellés affichés selon la disposition (AZERTY détecté quand c'est possible)
export const KEY_LABELS = {
  KeyW: 'Z', KeyA: 'Q', KeyS: 'S', KeyD: 'D', KeyJ: 'J', KeyK: 'K', KeyL: 'L', KeyU: 'U', KeyI: 'I', Space: 'Espace',
  Numpad1: '1', Numpad2: '2', Numpad3: '3', Numpad4: '4', Numpad5: '5', Numpad0: '0', Period: ';', Slash: '!', Semicolon: 'M', Quote: 'Ù',
};

const down = new Set();
const pressedEdge = new Set();
const listeners = new Set();
let layoutKnown = false;

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
  if (!e.repeat) pressedEdge.add(e.code);
  down.add(e.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  listeners.forEach((f) => f(e));
  if (!layoutKnown && navigator.keyboard && navigator.keyboard.getLayoutMap) {
    layoutKnown = true;
    navigator.keyboard.getLayoutMap().then((m) => {
      for (const code of Object.keys(KEY_LABELS)) { const k = m.get(code); if (k && k.length === 1) KEY_LABELS[code] = k.toUpperCase(); }
    }).catch(() => {});
  }
});
window.addEventListener('keyup', (e) => down.delete(e.code));
window.addEventListener('blur', () => down.clear());

export const onKey = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const keyLabel = (code) => KEY_LABELS[code] || code.replace('Key', '').replace('Digit', '');

function empty() { return { mx: 0, mz: 0, sx: 0, sy: 0, pressed: {}, held: {} }; }

/** Convertit une direction écran (sx droite, sy haut) en direction monde selon l'orientation de la caméra. */
export function screenToWorld(sx, sy, az) {
  const fx = -Math.sin(az), fz = -Math.cos(az);   // haut de l'écran = s'éloigner de la caméra
  const rx = Math.cos(az), rz = -Math.sin(az);
  return { x: rx * sx + fx * sy, z: rz * sx + fz * sy };
}

export class PlayerInput {
  constructor({ keys = [], pad = null, touch = null } = {}) {
    this.keys = keys;     // liste de tables de touches
    this.pad = pad;       // index de manette (ou null)
    this.touch = touch;   // contrôleur tactile
    this.prevPad = {};
    this.az = 0;
  }
  setPad(i) { this.pad = i; }
  read() {
    const o = empty();
    let sx = 0, sy = 0;
    for (const km of this.keys) {
      if (km.left && km.left.some((c) => down.has(c))) sx -= 1;
      if (km.right && km.right.some((c) => down.has(c))) sx += 1;
      if (km.up && km.up.some((c) => down.has(c))) sy += 1;
      if (km.down && km.down.some((c) => down.has(c))) sy -= 1;
      for (const a of ACTIONS) {
        if (!km[a]) continue;
        if (km[a].some((c) => down.has(c))) o.held[a] = true;
        if (km[a].some((c) => pressedEdge.has(c))) o.pressed[a] = true;
      }
    }
    // Manette
    if (this.pad != null) {
      const gp = navigator.getGamepads ? navigator.getGamepads()[this.pad] : null;
      if (gp) {
        const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
        const dz = 0.22;
        if (Math.hypot(ax, ay) > dz) { sx += ax; sy -= ay; }
        const b = (i) => gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5);
        if (b(14)) sx -= 1; if (b(15)) sx += 1; if (b(12)) sy += 1; if (b(13)) sy -= 1;
        const map = { basic: [0], s1: [2], s2: [3], s3: [1], dash: [5, 7], ult: [4, 6] };
        for (const a in map) {
          const h = map[a].some(b);
          if (h) o.held[a] = true;
          if (h && !this.prevPad[a]) o.pressed[a] = true;
          this.prevPad[a] = h;
        }
        this.gp = gp;
      }
    }
    if (this.touch) this.touch.merge(o, (x, y) => { sx += x; sy += y; });
    const l = Math.hypot(sx, sy);
    if (l > 1) { sx /= l; sy /= l; }
    o.sx = sx; o.sy = sy;
    const w = screenToWorld(sx, sy, this.az);
    o.mx = w.x; o.mz = w.z;
    return o;
  }
  rumble(strength, ms) {
    if (PlayerInput.noRumble) return;
    if (this.gp && this.gp.vibrationActuator && this.gp.vibrationActuator.playEffect) {
      this.gp.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(strength, 0, 1), weakMagnitude: clamp(strength * 0.7, 0, 1) }).catch(() => {});
    }
    if (this.touch && navigator.vibrate) navigator.vibrate(Math.round(ms * 0.6));
  }
}

/** À appeler une fois par pas de simulation, après lecture de toutes les entrées. */
export function endFrame() { pressedEdge.clear(); }
export const isDown = (c) => down.has(c);

/* ---------- Contrôles tactiles ---------- */
export class TouchControls {
  constructor(root, icons) {
    this.el = document.createElement('div');
    this.el.className = 'touch';
    this.el.innerHTML = `
      <div class="stick"><div class="stick-base"></div><div class="stick-knob"></div></div>
      <div class="tbuttons">
        <button data-a="basic" class="tb tb-basic">${icons.basic || ''}</button>
        <button data-a="s1" class="tb tb-s1">${icons.s1 || ''}</button>
        <button data-a="s2" class="tb tb-s2">${icons.s2 || ''}</button>
        <button data-a="s3" class="tb tb-s3">${icons.s3 || ''}</button>
        <button data-a="dash" class="tb tb-dash">${icons.dash || ''}</button>
        <button data-a="ult" class="tb tb-ult">${icons.ult || ''}</button>
      </div>`;
    root.appendChild(this.el);
    this.held = {}; this.edge = {};
    this.vec = { x: 0, y: 0 };
    const stick = this.el.querySelector('.stick'), knob = this.el.querySelector('.stick-knob');
    let sid = null, ox = 0, oy = 0;
    stick.addEventListener('pointerdown', (e) => {
      sid = e.pointerId; stick.setPointerCapture(sid);
      const r = stick.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2;
      move(e);
    });
    const move = (e) => {
      if (e.pointerId !== sid) return;
      let dx = e.clientX - ox, dy = e.clientY - oy;
      const R = 52, l = Math.hypot(dx, dy);
      if (l > R) { dx *= R / l; dy *= R / l; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.vec.x = dx / R; this.vec.y = -dy / R;
    };
    stick.addEventListener('pointermove', move);
    const up = (e) => { if (e.pointerId !== sid) return; sid = null; this.vec.x = this.vec.y = 0; knob.style.transform = ''; };
    stick.addEventListener('pointerup', up); stick.addEventListener('pointercancel', up);
    this.el.querySelectorAll('.tb').forEach((b) => {
      const a = b.dataset.a;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.held[a] = true; this.edge[a] = true; b.classList.add('down'); });
      const rel = () => { this.held[a] = false; b.classList.remove('down'); };
      b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel); b.addEventListener('pointerleave', rel);
    });
  }
  show(v) { this.el.classList.toggle('on', v); }
  merge(o, addMove) {
    if (Math.hypot(this.vec.x, this.vec.y) > 0.18) addMove(this.vec.x, this.vec.y);
    for (const a of ACTIONS) {
      if (this.held[a]) o.held[a] = true;
      if (this.edge[a]) { o.pressed[a] = true; this.edge[a] = false; }
    }
  }
}
