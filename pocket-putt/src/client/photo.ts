/** Photos de profil : affichage partout où apparaît un joueur, et choix de sa propre photo (cadrage au doigt). */
import { avatar } from './icons.ts';
import { api, net } from './net.ts';
import { art } from './art.ts';
import { lien } from './qui.ts';

export interface Who { uid?: string | null; avatar: string; /** version de sa photo, 0 ou absent = aucune */ ph?: number }
const SIZE = 192, LIMIT = 25500, OK = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
/** Photos déjà reçues, par joueur et par version ; `''` = en cours de chargement ou introuvable. */
const known = new Map<string, string>();
const img = (d: string) => `<img src="${d}" alt="" draggable="false">`;
export function face(o: Who | Record<string, any>, ring = '', c = ''): string {
  const n = (o as { pres?: number }).pres; if (n) c += ` pr p${n}`;
  const h = avatar(o.avatar, ring, c).replace('<span', '<span' + lien(o)); if (!o.ph || !o.uid || !/^[\w-]+$/.test(o.uid)) return h; const k = `${o.uid}:${+o.ph}`, d = known.get(k);
  if (d) return h.replace(/<svg[\s\S]*<\/svg>/, img(d)); if (d === undefined) void load(o.uid, k); return h.replace('<span', `<span data-ph="${k}"`);
}
async function load(uid: string, k: string) {
  known.set(k, ''); const r = await net.ask('photo', { uid }); if (r.error) { setTimeout(() => known.delete(k), 3000); return; }
  if (typeof r.data !== 'string' || !OK.test(r.data)) return; if (known.size > 80) for (const x of [...known.keys()].slice(0, 30)) known.delete(x);
  known.set(k, r.data); known.set(`${uid}:${r.v}`, r.data); for (const e of document.querySelectorAll(`[data-ph="${k}"]`)) { e.innerHTML = img(r.data); e.removeAttribute('data-ph'); }
}

/** Enregistre (ou supprime, avec `null`) sa photo. Renvoie un message d'erreur, ou rien si tout va bien. */
export async function savePhoto(uid: string, data: string | null): Promise<string | null> {
  const r = await api('photo', { data }); if (r.error) return r.error as string; if (data) known.set(`${uid}:${r.v}`, data); return null;
}
/** Ouvre la galerie du téléphone. Doit être appelé directement par le toucher, sinon iOS refuse. */
export function pickPhoto(done: (data: string) => Promise<string | null>, fail: (msg: string) => void) {
  document.querySelector('#pick')?.remove(); const i = document.createElement('input'); i.type = 'file'; i.id = 'pick'; i.accept = 'image/*'; i.hidden = true; document.body.append(i);
  i.onchange = () => { const f = i.files?.[0]; i.remove(); if (!f) return; const url = URL.createObjectURL(f), m = new Image(); m.onload = () => { if (m.naturalWidth < 16 || m.naturalHeight < 16) { URL.revokeObjectURL(url); fail('Cette image est trop petite.'); } else crop(m, url, done, fail); }; m.onerror = () => { URL.revokeObjectURL(url); fail('Cette image ne peut pas être lue.'); }; m.src = url; };
  i.click();
}
export function closeCrop() { (document.querySelector('#crop') as HTMLElement & { bye?: () => void } | null)?.bye?.(); }
function crop(m: HTMLImageElement, url: string, done: (data: string) => Promise<string | null>, fail: (msg: string) => void) {
  closeCrop(); const e = document.createElement('div') as HTMLElement & { bye?: () => void }; e.id = 'crop';
  e.innerHTML = `<h2>Cadre ta photo</h2><div class="frame"><canvas></canvas><i></i></div><label>${art('target')}<input type="range" min="0" max="1" step="0.001" value="0" aria-label="Zoom"></label><p>Glisse pour déplacer, écarte deux doigts pour zoomer.</p><div class="row"><button class="btn glass grow" data-c="no"><span>Annuler</span></button><button class="btn sun grow" data-c="ok"><span>Utiliser</span></button></div>`;
  document.body.append(e); e.bye = () => { e.remove(); URL.revokeObjectURL(url); };
  const box = e.querySelector('.frame') as HTMLElement, cv = e.querySelector('canvas')!, zoom = e.querySelector('input')!, W = m.naturalWidth, H = m.naturalHeight, side = Math.min(W, H), MAX = Math.max(1.5, Math.min(5, side / 90)), n = box.clientWidth, d = Math.min(3, devicePixelRatio || 1); cv.width = cv.height = n * d;
  /** Centre du cadre dans l'image, et agrandissement : 1 = l'image remplit juste le cadre. */
  let z = 1, cx = W / 2, cy = H / 2;
  const paint = (g: CanvasRenderingContext2D, px: number) => { const s = side / z; g.fillStyle = '#fff'; g.fillRect(0, 0, px, px); g.imageSmoothingQuality = 'high'; g.drawImage(m, cx - s / 2, cy - s / 2, s, s, 0, 0, px, px); };
  const show = () => { z = Math.max(1, Math.min(MAX, z)); const h = side / z / 2; cx = Math.max(h, Math.min(W - h, cx)); cy = Math.max(h, Math.min(H - h, cy)); zoom.value = String(Math.log(z) / Math.log(MAX)); paint(cv.getContext('2d')!, cv.width); }; show();
  const at = new Map<number, [number, number]>(), mid = () => { const l = [...at.values()]; return [l.reduce((a, p) => a + p[0], 0) / l.length, l.reduce((a, p) => a + p[1], 0) / l.length, l.length > 1 ? Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) : 0]; };
  box.onpointerdown = (q) => { if (at.size > 1) return; at.set(q.pointerId, [q.clientX, q.clientY]); try { box.setPointerCapture(q.pointerId); } catch { /* pointeur déjà relâché */ } };
  box.onpointermove = (q) => {
    if (!at.has(q.pointerId)) return; const a = mid(); at.set(q.pointerId, [q.clientX, q.clientY]); const b = mid(), r = box.getBoundingClientRect(), s = side / z / n; cx -= (b[0] - a[0]) * s; cy -= (b[1] - a[1]) * s;
    if (a[2] > 10 && b[2] > 10) { const u = b[0] - r.left - n / 2, v = b[1] - r.top - n / 2, k = side / n; const z0 = z; z = Math.max(1, Math.min(MAX, z * (b[2] / a[2]))); cx += u * k * (1 / z0 - 1 / z); cy += v * k * (1 / z0 - 1 / z); } show();
  };
  box.onpointerup = box.onpointercancel = (q) => { at.delete(q.pointerId); }; box.onwheel = (q) => { q.preventDefault(); z *= Math.exp(-q.deltaY / 400); show(); }; zoom.oninput = () => { z = MAX ** Number(zoom.value); show(); };
  e.onclick = async (q) => {
    const b = (q.target as HTMLElement).closest('[data-c]') as HTMLButtonElement | null; q.stopPropagation(); if (!b) return; if (b.dataset.c === 'no') return e.bye!();
    b.disabled = true; const o = document.createElement('canvas'); o.width = o.height = SIZE; paint(o.getContext('2d')!, SIZE); let out = ''; for (let k = 0.86; k > 0.2; k -= 0.08) { out = o.toDataURL('image/jpeg', k); if (out.length <= LIMIT) break; } // redessinée : aucune donnée cachée (lieu, date) ne part avec elle
    const err = await done(out); if (err) { b.disabled = false; fail(err); } else e.bye!();
  };
}
