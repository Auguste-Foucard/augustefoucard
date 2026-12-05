/* Mode commerçant : prévisualisation des réglages (localStorage uniquement). */
import qrcode from './vendor/qrcode.mjs';
import { baseConfig, readOverrides, writeOverrides, clearOverrides, merge, applyPalette, esc } from './settings.js';

const form = document.getElementById('form');
const frame = document.getElementById('frame');
const toastEl = document.getElementById('toast');
let view = '';
let cfg = merge(baseConfig, readOverrides());

const PRESETS = {
  '57 Grains': baseConfig.palette,
  Pistache: { paper: '#EFF0E4', cream: '#F8F8EF', tint: '#E0E3CF', taupe: '#5F6B4E', ink: '#56614A', accent: '#C2683F', coffee: '#3E3A2E' },
  Montmartre: { paper: '#ECEFF1', cream: '#F7F9FA', tint: '#D9E0E6', taupe: '#3F5A73', ink: '#3B5266', accent: '#C4513A', coffee: '#2B2E35' },
  Tomette: { paper: '#F7ECE4', cream: '#FCF6F1', tint: '#EFD9CB', taupe: '#A44737', ink: '#8E4636', accent: '#2F5D62', coffee: '#4A2C24' },
};
const COLOR_LABELS = { paper: 'Papier', cream: 'Rehauts', tint: 'Aplat clair', taupe: 'Textes & logo', ink: 'Trait', accent: 'Accent', coffee: 'Brun café' };

const get = (o, path) => path.split('.').reduce((a, k) => a?.[k], o);
const set = (o, path, v) => {
  const ks = path.split('.');
  let a = o;
  ks.slice(0, -1).forEach((k) => (a = a[k] ??= {}));
  a[ks.at(-1)] = v;
};

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => toastEl.classList.remove('on'), 1800);
}

/* ---------- remplissage du formulaire ---------- */
function fillForm() {
  for (const el of form.querySelectorAll('[name]')) {
    const n = el.name;
    if (n === 'logoFile') continue;
    const v = get(cfg, n);
    if (el.type === 'checkbox') el.checked = !!v;
    else if (n === 'reward.conditions') el.value = (v || []).join('\n');
    else el.value = v ?? '';
    if (el.type === 'range') el.nextElementSibling.value = el.value;
  }
  const colors = document.getElementById('colors');
  colors.innerHTML = Object.keys(COLOR_LABELS)
    .map((k) => `<label>${COLOR_LABELS[k]}<input type="color" data-color="${k}" value="${cfg.palette[k]}"></label>`)
    .join('');
  document.getElementById('presets').innerHTML = Object.entries(PRESETS)
    .map(([name, p]) => `<button type="button" data-preset="${esc(name)}"><i>${['paper', 'taupe', 'ink', 'accent', 'coffee'].map((k) => `<b style="background:${p[k]}"></b>`).join('')}</i>${esc(name)}</button>`)
    .join('');
  applyPalette(cfg.palette);
}

/* ---------- lecture du formulaire → réglages ---------- */
function readForm() {
  const next = merge(baseConfig, {});
  for (const el of form.querySelectorAll('[name]')) {
    const n = el.name;
    if (n === 'logoFile') continue;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.type === 'range') v = +v;
    if (n === 'reward.conditions') v = el.value.split('\n').map((s) => s.trim()).filter(Boolean);
    if (typeof v === 'string') v = v.trim();
    if (v === '' && typeof get(baseConfig, n) === 'string') v = get(baseConfig, n);
    set(next, n, v);
  }
  for (const el of document.querySelectorAll('[data-color]')) next.palette[el.dataset.color] = el.value.toUpperCase();
  next.brand.logoImage = cfg.brand.logoImage || null;
  // la mention de démonstration n'est pas modifiable dans le prototype
  next.reward.disclaimer = baseConfig.reward.disclaimer;
  return next;
}

/** Ne garde que ce qui diffère de config.js. */
function diff(a, b) {
  if (JSON.stringify(a) === JSON.stringify(b)) return undefined;
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) {
    const out = {};
    for (const k of Object.keys(a)) {
      const d = diff(a[k], b?.[k]);
      if (d !== undefined) out[k] = d;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return a;
}

let timer = 0;
function commit(reload = true) {
  cfg = readForm();
  writeOverrides(diff(cfg, baseConfig) || {});
  applyPalette(cfg.palette);
  renderQR();
  if (reload) {
    clearTimeout(timer);
    timer = setTimeout(reloadFrame, 450);
  }
}
function reloadFrame() {
  frame.src = `../?nointro${view ? '&' + view : ''}&t=${Date.now()}`;
}

form.addEventListener('input', (e) => {
  if (e.target.type === 'range') e.target.nextElementSibling.value = e.target.value;
  if (e.target.name === 'logoFile') return;
  commit();
});
form.addEventListener('change', (e) => {
  if (e.target.name !== 'logoFile') return;
  const file = e.target.files?.[0];
  if (!file) return;
  if (file.size > 300 * 1024) {
    toast('Image trop lourde (300 Ko max).');
    e.target.value = '';
    return;
  }
  const r = new FileReader();
  r.onload = () => {
    cfg.brand.logoImage = r.result;
    commit();
    toast('Logo importé (dans ce navigateur uniquement).');
  };
  r.readAsDataURL(file);
});
document.getElementById('clearLogo').addEventListener('click', () => {
  cfg.brand.logoImage = null;
  form.querySelector('[name="logoFile"]').value = '';
  commit();
});
document.getElementById('presets').addEventListener('click', (e) => {
  const b = e.target.closest('[data-preset]');
  if (!b) return;
  const p = PRESETS[b.dataset.preset];
  for (const el of document.querySelectorAll('[data-color]')) el.value = p[el.dataset.color];
  commit();
});
document.getElementById('apply').addEventListener('click', () => {
  commit(false);
  reloadFrame();
  toast('Aperçu mis à jour.');
});
document.getElementById('reset').addEventListener('click', () => {
  clearOverrides();
  cfg = merge(baseConfig, {});
  fillForm();
  renderQR();
  reloadFrame();
  toast('Réglages d’origine restaurés.');
});
document.getElementById('export').addEventListener('click', () => {
  const data = readForm();
  const text = `/* Configuration exportée depuis le mode commerçant — ${new Date().toLocaleDateString('fr-FR')}.\n   Remplacez config.js par ce fichier pour appliquer ces réglages à tous les joueurs. */\n\nexport default ${JSON.stringify(data, null, 2)};\n`;
  download(new Blob([text], { type: 'text/javascript' }), 'config.js');
});
document.getElementById('views').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  view = b.dataset.v;
  document.querySelectorAll('#views button').forEach((x) => x.classList.toggle('on', x === b));
  reloadFrame();
});

/* ---------- QR code ---------- */
const urlIn = document.getElementById('url');
urlIn.value = new URL('../', location.href).href;
urlIn.addEventListener('input', renderQR);
function qrSVG(text, size = 132) {
  const q = qrcode(0, 'H');
  q.addData(text || ' ');
  q.make();
  const n = q.getModuleCount();
  const m = 2;
  const cell = size / (n + m * 2);
  const ink = cfg.palette.coffee;
  const paper = cfg.palette.cream;
  const c0 = Math.floor(n / 2) - 3;
  const c1 = Math.ceil(n / 2) + 3;
  let d = '';
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if (!q.isDark(r, c)) continue;
      if (r >= c0 && r < c1 && c >= c0 && c < c1) continue; // place pour le grain central
      const x = (c + m) * cell;
      const y = (r + m) * cell;
      d += `M${(x + cell * 0.08).toFixed(2)} ${(y + cell * 0.08).toFixed(2)}h${(cell * 0.84).toFixed(2)}v${(cell * 0.84).toFixed(2)}h${(-cell * 0.84).toFixed(2)}z`;
    }
  const cx = size / 2;
  const s = (cell * (c1 - c0)) / 40;
  const bean = `<g transform="translate(${cx} ${cx}) rotate(-24) scale(${(s * 0.92).toFixed(3)})"><path d="M0.5 -15C8 -14 12 -7 11.6 1C11 9 6 15 -1 15C-8 14.6 -12 8 -11.6 -1C-11 -9 -7 -15 0.5 -15Z" fill="${cfg.palette.accent}"/><path d="M1.6 -12C-5 -5 6 4 -1.2 12" fill="none" stroke="${paper}" stroke-width="2.2" stroke-linecap="round"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="6" fill="${paper}"/><path d="${d}" fill="${ink}"/>${bean}</svg>`;
}
function renderQR() {
  document.getElementById('qr').innerHTML = qrSVG(urlIn.value);
}
document.getElementById('dlSvg').addEventListener('click', () => download(new Blob([qrSVG(urlIn.value, 512)], { type: 'image/svg+xml' }), 'qr-chaque-grain-compte.svg'));
document.getElementById('dlPng').addEventListener('click', async () => {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(qrSVG(urlIn.value, 1024));
  await img.decode();
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  c.getContext('2d').drawImage(img, 0, 0);
  c.toBlob((b) => download(b, 'qr-chaque-grain-compte.png'));
});
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

fillForm();
renderQR();
