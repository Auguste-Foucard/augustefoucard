// Icônes de compétences illustrées (SVG vectoriel) : médaillon peint aux couleurs de l'élément + pictogramme.
// Aucune image externe ni emoji : tout est dessiné ici pour rester net à toutes les tailles.

const PAL = {
  ice: { a: '#e9fbff', b: '#7fd0f6', c: '#2f6fb4', d: '#1c3d78', glyph: '#ffffff', glow: '#bff1ff' },
  fire: { a: '#fff1c4', b: '#ffad4a', c: '#e0482a', d: '#7a1d2a', glyph: '#fff8e6', glow: '#ffe08a' },
  nature: { a: '#f4ffd8', b: '#a8e07a', c: '#4f9a3e', d: '#24502c', glyph: '#fffbea', glow: '#e9ffb8' },
  neutral: { a: '#fff6ea', b: '#e8c9a8', c: '#9a6a8a', d: '#4a2f4f', glyph: '#fffaf2', glow: '#ffe9c4' },
};

let uid = 0;

/** Médaillon : fond dégradé, reflet satiné, liseré doré, pictogramme avec ombre portée. */
function badge(el, glyph, { ult = false } = {}) {
  const p = PAL[el] || PAL.neutral;
  const id = 'ic' + (uid++);
  const frame = ult
    ? `<path d="M32 2 L58 17 L58 47 L32 62 L6 47 L6 17 Z" fill="url(#${id}g)" stroke="#f6d27a" stroke-width="2.6"/>
       <path d="M32 7 L53.5 19.5 L53.5 44.5 L32 57 L10.5 44.5 L10.5 19.5 Z" fill="none" stroke="${p.a}" stroke-opacity=".35" stroke-width="1.2"/>`
    : `<rect x="3" y="3" width="58" height="58" rx="17" fill="url(#${id}g)" stroke="${p.d}" stroke-opacity=".55" stroke-width="2"/>
       <rect x="6.5" y="6.5" width="51" height="51" rx="14" fill="none" stroke="${p.a}" stroke-opacity=".35" stroke-width="1.2"/>`;
  return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="${id}g" cx="35%" cy="28%" r="85%">
      <stop offset="0" stop-color="${p.b}"/><stop offset=".55" stop-color="${p.c}"/><stop offset="1" stop-color="${p.d}"/>
    </radialGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <filter id="${id}f" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1.6" stdDeviation="1.2" flood-color="${p.d}" flood-opacity=".75"/>
    </filter>
  </defs>
  ${frame}
  <ellipse cx="26" cy="17" rx="19" ry="9" fill="url(#${id}s)"/>
  <g filter="url(#${id}f)" fill="${p.glyph}" stroke="${p.glyph}" stroke-linecap="round" stroke-linejoin="round">${glyph(p)}</g>
</svg>`;
}

const snowflake = (cx, cy, r, w = 3) => {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3, ca = Math.cos(a), sa = Math.sin(a);
    const x1 = cx + ca * r, y1 = cy + sa * r;
    d += `M${cx} ${cy}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
    const bx = cx + ca * r * 0.58, by = cy + sa * r * 0.58;
    for (const s of [1, -1]) {
      const b = a + s * 0.75;
      d += `M${bx.toFixed(1)} ${by.toFixed(1)}l${(Math.cos(b) * r * 0.32).toFixed(1)} ${(Math.sin(b) * r * 0.32).toFixed(1)}`;
    }
  }
  return `<path d="${d}" fill="none" stroke-width="${w}"/>`;
};
const flame = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" stroke="none" d="M0 -14 C5 -8 9 -4 8 3 C7.5 9 3.5 12 0 12 C-3.5 12 -8 9 -8 3 C-8 -2 -4 -4 -3 -9 C-1 -5 1 -4 1 -4 C1.5 -8 0.5 -11 0 -14 Z"/>`;
const fist = (x, y, s, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" stroke="none">
  <rect x="-10" y="-9" width="20" height="17" rx="6"/>
  <rect x="-10" y="-13" width="5.4" height="8" rx="2.7"/><rect x="-4.6" y="-14" width="5.4" height="9" rx="2.7"/><rect x="0.8" y="-13.5" width="5.4" height="8.5" rx="2.7"/><rect x="5.6" y="-12" width="4.8" height="7" rx="2.4"/>
  <rect x="-8" y="7" width="16" height="6" rx="2" opacity=".85"/></g>`;
const shield = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="13" stroke="none"/><circle r="9" fill="none" stroke-width="1.6" opacity=".45" stroke="#000"/><circle r="3" stroke="none" opacity=".5" fill="#000"/></g>`;
const shroom = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="none">
  <path d="M-15 0 C-15 -11 -7 -16 0 -16 C7 -16 15 -11 15 0 C9 2 -9 2 -15 0 Z"/>
  <path d="M-5 1 L5 1 L6 12 C3 14 -3 14 -6 12 Z" opacity=".8"/></g>`;

export const ICONS = {
  /* ---- Reine des Glaces ---- */
  q_basic: () => badge('ice', () => `
    <path d="M14 46 C20 30 34 20 50 18" fill="none" stroke-width="3" opacity=".55" stroke-dasharray="2 5"/>
    <g transform="rotate(-38 32 32)"><rect x="29.5" y="24" width="5" height="30" rx="2.5" stroke="none"/>
    <rect x="18" y="11" width="28" height="15" rx="4.5" stroke="none"/><rect x="20" y="14" width="24" height="3" rx="1.5" fill="#bfeaff" stroke="none"/></g>`),
  q_block: () => badge('ice', () => `
    <path d="M30 14 L46 22 L46 40 L30 48 L14 40 L14 22 Z" stroke="none"/>
    <path d="M30 14 L46 22 L30 30 L14 22 Z" fill="#dff6ff" stroke="none"/>
    <path d="M30 30 L30 48" stroke="#6fb6e6" stroke-width="1.6" fill="none"/>
    <path d="M50 28 L58 28 M50 34 L56 34 M50 40 L58 40" stroke-width="2.6" fill="none" opacity=".8"/>`),
  q_rink: () => badge('ice', () => `
    <ellipse cx="32" cy="40" rx="24" ry="10" fill="none" stroke-width="3"/>
    <ellipse cx="32" cy="40" rx="15" ry="5.5" fill="none" stroke-width="2" opacity=".6"/>
    ${snowflake(32, 22, 10, 2.8)}`),
  q_royal: () => badge('ice', () => `
    <path d="M10 48 L54 48" stroke-width="3" fill="none"/>
    <path d="M32 44 L36 52 M24 46 L18 54 M40 46 L46 54" stroke-width="2.4" fill="none" opacity=".8"/>
    <rect x="29.5" y="10" width="5" height="22" rx="2.5" stroke="none"/>
    <rect x="18" y="30" width="28" height="14" rx="4.5" stroke="none"/>
    <path d="M24 9 L27 3 L32 8 L37 3 L40 9 Z" fill="#f6d27a" stroke="none"/>`),
  q_dash: () => badge('ice', () => `
    <path d="M18 42 C26 42 30 36 34 28 C37 22 42 18 50 18" fill="none" stroke-width="4.5"/>
    <path d="M12 48 L50 48" stroke-width="3" fill="none"/>
    <path d="M8 30 L20 30 M6 37 L18 37" stroke-width="2.6" fill="none" opacity=".75"/>
    ${snowflake(48, 36, 5, 1.8)}`),
  q_ult: () => badge('ice', () => `
    <circle cx="32" cy="33" r="19" fill="none" stroke-width="2.4" opacity=".6"/>
    ${snowflake(32, 33, 15, 3.4)}
    <circle cx="32" cy="33" r="3.2" stroke="none"/>`, { ult: true }),
  q_passive: () => badge('ice', () => `
    <path d="M18 18 L30 18 L32 34 C38 36 44 38 46 42 L18 42 Z" stroke="none"/>
    <path d="M12 49 C20 49 40 49 50 49 C54 49 56 47 56 44" fill="none" stroke-width="3"/>
    <path d="M16 42 L16 49 M44 42 L44 49" stroke-width="2.4" fill="none"/>`),

  /* ---- Berserker de Feu ---- */
  b_basic: () => badge('fire', () => `
    ${fist(36, 33, 1.05, 90)}
    <path d="M8 24 L20 24 M6 32 L18 32 M8 40 L20 40" stroke-width="3" fill="none" opacity=".8"/>`),
  b_upper: () => badge('fire', () => `
    ${fist(32, 34, 1.05)}
    <path d="M22 54 C24 48 26 50 28 46 M42 54 C40 48 38 50 36 46" stroke-width="2.6" fill="none" opacity=".75"/>
    <path d="M32 4 L40 12 L24 12 Z" stroke="none"/>`),
  b_fireball: () => badge('fire', () => `
    <path d="M8 40 C16 36 20 30 26 30 M10 50 C18 44 24 40 30 40 M12 28 C18 26 22 22 28 22" stroke-width="3" fill="none" opacity=".75"/>
    <circle cx="40" cy="31" r="13" stroke="none"/>
    <circle cx="40" cy="31" r="7" fill="#ffd07a" stroke="none"/>`),
  b_slam: () => badge('fire', () => `
    ${fist(32, 24, 1.0, 180)}
    <path d="M8 46 L56 46" stroke-width="3" fill="none"/>
    <path d="M32 46 L28 54 M32 46 L38 55 M20 46 L14 52 M44 46 L50 52" stroke-width="2.4" fill="none" opacity=".85"/>`),
  b_dash: () => badge('fire', () => `
    <path d="M14 32 L44 32" stroke-width="5" fill="none"/>
    <path d="M38 20 L54 32 L38 44 Z" stroke="none"/>
    ${flame(14, 34, 0.75)}`),
  b_ult: () => badge('fire', () => `
    <path d="M8 54 L24 30 L40 30 L56 54 Z" stroke="none"/>
    <path d="M24 30 L28 36 L32 31 L36 36 L40 30" fill="#ffd07a" stroke="none"/>
    ${flame(32, 20, 1.0)}
    <circle cx="18" cy="16" r="2.6" stroke="none"/><circle cx="46" cy="13" r="2.2" stroke="none"/>`, { ult: true }),
  b_passive: () => badge('fire', () => `
    ${flame(32, 30, 1.45)}
    <path d="M22 50 L32 44 L42 50 M22 56 L32 50 L42 56" stroke-width="2.8" fill="none"/>`),

  /* ---- Chevalier Champignon ---- */
  m_basic: () => badge('nature', () => `
    ${shield(30, 33, 1.25)}
    <path d="M48 20 L56 20 M50 30 L58 30 M48 40 L56 40" stroke-width="2.6" fill="none" opacity=".8"/>`),
  m_shroom: () => badge('nature', () => `
    ${shroom(32, 40, 1.0)}
    <path d="M14 22 C20 10 26 10 30 20 M34 20 C38 10 44 10 50 22" stroke-width="2.6" fill="none" opacity=".85"/>`),
  m_counter: () => badge('nature', () => `
    ${shield(30, 34, 1.0)}
    <path d="M44 16 C54 22 54 40 44 48" stroke-width="3.4" fill="none"/>
    <path d="M40 44 L46 50 L48 41 Z" stroke="none"/>
    <path d="M10 14 L18 22" stroke-width="3" fill="none"/>`),
  m_charge: () => badge('nature', () => `
    ${shield(38, 32, 1.1)}
    <path d="M6 24 L20 24 M4 32 L18 32 M6 40 L20 40" stroke-width="3" fill="none" opacity=".8"/>`),
  m_dash: () => badge('nature', () => `
    <circle cx="32" cy="32" r="12" stroke="none"/>
    <path d="M14 20 C20 10 40 8 50 18" stroke-width="3" fill="none"/><path d="M50 10 L51 19 L42 19 Z" stroke="none"/>
    <path d="M50 44 C44 54 24 56 14 46" stroke-width="3" fill="none"/><path d="M14 54 L13 45 L22 45 Z" stroke="none"/>`),
  m_ult: () => badge('nature', () => `
    <ellipse cx="32" cy="50" rx="26" ry="6" fill="none" stroke-width="2.6" opacity=".75"/>
    ${shroom(32, 34, 1.45)}`, { ult: true }),
  m_passive: () => badge('nature', () => `
    <path d="M20 46 C20 40 44 40 44 34 C44 28 20 28 20 22 C20 16 44 16 44 12" stroke-width="3.6" fill="none"/>
    <path d="M18 52 L46 52" stroke-width="3.4" fill="none"/>
    <path d="M44 12 C50 10 54 14 52 18 C48 18 46 16 44 12 Z" stroke="none"/>`),
};

// Chaque insertion reçoit des identifiants de dégradés uniques : une icône masquée ailleurs
// (display:none) ne doit jamais priver une autre copie de ses dégradés.
const cache = {};
let inst = 0;
export function icon(name) {
  if (!ICONS[name]) return '';
  const tpl = cache[name] || (cache[name] = ICONS[name]());
  const n = ++inst;
  return tpl.replace(/ic(\d+)([gsf])/g, (m, a, b) => `ic${a}_${n}${b}`);
}

/* ---- Pictogrammes d'interface (traits simples, couleur héritée) ---- */
const ui = (d, extra = '') => `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}${extra}</svg>`;
export const UI = {
  pause: ui('<path d="M8 5v14M16 5v14"/>'),
  play: ui('<path d="M7 4.5 19 12 7 19.5Z" fill="currentColor"/>'),
  back: ui('<path d="M15 5 8 12l7 7"/>'),
  next: ui('<path d="M9 5l7 7-7 7"/>'),
  gear: ui('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'),
  restart: ui('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>'),
  home: ui('<path d="M4 11 12 4l8 7"/><path d="M6.5 9.5V20h11V9.5"/>'),
  sound: ui('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  muted: ui('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  trophy: ui('<path d="M8 4h8v5a4 4 0 0 1-8 0Z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/>'),
  sword: ui('<path d="M14.5 4H20v5.5L10 19.5 4.5 14Z"/><path d="M7 11.5l5.5 5.5M5 19l-1.5 1.5"/>'),
  users: ui('<circle cx="8.5" cy="8" r="3.2"/><circle cx="16.5" cy="9" r="2.6"/><path d="M3 19.5c.6-3.5 2.8-5.2 5.5-5.2s4.9 1.7 5.5 5.2M14.5 14.6c2.6-.4 5.6.8 6.5 4.9"/>'),
  target: ui('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  sliders: ui('<path d="M4 7h10M18 7h2M4 17h3M11 17h9"/><circle cx="16" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  keyboard: ui('<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M7 14h10"/>'),
  pad: ui('<path d="M7 7h10a5 5 0 0 1 4.6 6.9l-1 2.4a2.6 2.6 0 0 1-4.4.6L14.5 15h-5l-1.7 1.9a2.6 2.6 0 0 1-4.4-.6l-1-2.4A5 5 0 0 1 7 7Z"/><path d="M7.5 10v3M6 11.5h3"/><path d="M15.5 11h.01M17.5 13h.01"/>'),
  touch: ui('<path d="M9 11V5.5a1.6 1.6 0 0 1 3.2 0V11l4.3.8a2 2 0 0 1 1.6 2.3l-.9 4.7a2 2 0 0 1-2 1.7H10a2 2 0 0 1-1.6-.8L5.3 15.6a1.5 1.5 0 0 1 2.2-2Z"/>'),
  close: ui('<path d="M6 6l12 12M18 6 6 18"/>'),
  rotate: ui('<path d="M20 12a8 8 0 0 1-14.5 4.6M4 12A8 8 0 0 1 18.5 7.4"/><path d="M19 3v4.6h-4.6M5 21v-4.6h4.6"/>'),
  lock: ui('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  star: ui('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8Z" fill="currentColor"/>'),
  bolt: ui('<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6Z" fill="currentColor"/>'),
};
