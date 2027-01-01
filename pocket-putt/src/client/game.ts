/** Vue de match : visée tactile, prédiction locale, lissage des autres joueurs, tableau de marque. */
import { SEM } from '../shared/semaine.ts';
import { course } from '../shared/courses.ts';
import { H, ROOM, sizeOf, W, type Course } from '../shared/course.ts';
import { BALL_R, HZ, MODS, SPIN, TUNE, WAVE_R, type Act, type Area, compile, flowAt, HOLE_R, forceOf, grain, simulate, speedOf, spread, surfaceAt, type Params, type Shot, type SimEvent, type SimResult, type World } from '../shared/physics.ts';
import { drawBubble, drawField, drawMoor, drawRam, drawAegis, drawDizzy, drawRipples, drawShade, drawVeil, drawWave, drawWraith, type Ripple } from './atouts.ts';
import { inTee, teeClamp } from '../shared/tee.ts';
import { ACT, BALL, cardTint, PORTAL, POWERS, QUICK, type PowerId } from '../shared/data.ts';
import { spotErr } from '../shared/cartes.ts';
import { drawAura } from './auras.ts';
import { ETAT, hex, paintDock, paintFly, paintNote, paintSpot, type Etat, type Played, type View as CardView } from './dock.ts';
import { drawArea, drawBadge, drawGiant, drawMirror, drawReach, drawSpot, drawWard, spotR } from './pouvoirs.ts';
import { aimP, aside, doomed, mark, marks as flags, modOf, radius, worldOf, type Mark, IN_WATER, NOT_PLAYED, TEAM as TEAMS, podium, scored, stake, arrivee, type RoundRes, type Match, type Seg, type Slot } from '../shared/match.ts';
import { airDuDesert, biomeOf, natif, pickBiome, skin } from './skins.ts';
import { ballOf, drawRoll, paintStatic, palOf, rolled, Scene, teeGlow, upright, type Rot, type View } from './render.ts';
import { etape } from '../shared/ligue.ts';
import { effect } from './balls.ts';
import { drawFinish, idle, lasts } from './finish.ts';
import { bounceLasts, drawBounce } from './rebonds.ts';
import { drawTrail, feed, newPath, sparks, type Path } from './trails.ts';
import { icon } from './icons.ts';
import { face as pic } from './photo.ts';
import { buzz, finishSound, prefs, rolling, savePrefs, sfx } from './audio.ts';
import { net } from './net.ts';
import * as clk from './clock.ts';

/** Durée de l'alerte de fin de tour, en secondes. */
const HURRY = 5;
export { hex };
const TAU = Math.PI * 2;
export const TEAM = ['#2f86d6', '#e23f45', '#f0a21f', '#3f9d5a'];
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Trajet d'une balle pendant le tir en cours. */
interface Track { path: number[]; at: number; holed: boolean; water: boolean; killed?: boolean; hit: boolean; x: number; y: number }
/** Visée affichée : direction (unitaire) et puissance de 0 à 1. */
interface Aim { dx: number; dy: number; p: number }
/** Balle côté client : `set` = posée dans la zone de départ mais encore déplaçable. */
type Ball = Match['balls'][number] & { set?: boolean };
interface Ghost { /** rayon affiché : Colosse grossit, Miniature rétrécit */ r?: number; /** sous l'eau, poussée par un obstacle : elle va revenir */ under?: boolean; /** tombée dans le trou, poussée par un obstacle */ drop?: boolean; /** hauteur du vol après une catapulte, de 0 à 1 */ air?: number; /** adversaire virtuel : ses gestes de placement à venir, [x, y, tick], et sa balle apparaît */ sit?: [number, number, number][]; pop?: number; /** visible à l'image précédente */ seen?: boolean; tr: Track | null; x: number; y: number; /** orientation de la balle, et ses poses intermédiaires sur cette image */ rot: Rot; poses: Rot[]; /** vitesse de la surface de la balle : elle rejoint sa vitesse de déplacement plus ou moins vite selon le sol */ sx: number; sy: number; /** choc : la balle s'écrase un instant contre ce qu'elle touche */ hit: { t: number; a: number; p: number } | null; mark: [number, number] | null; sunk: number; puff: boolean; /** point de contact à montrer cette image */ touch?: [number, number]; /** place de son pseudo autour de la balle, et décalage affiché */ lab?: { k: number; x: number; y: number }; /** traînée native de sa balle */ path: Path; /** entraînée par une zone à flèches : intensité de l'effet et sens */ flow: number; dir: readonly [number, number]; /** écart d'affichage qui se résorbe quand le serveur confirme un tir */ ox: number; oy: number; /** vitesse affichée (unités/s) et direction */ v: number; a: number; say?: { t: number; text: string } }
/** Tir affiché : une seule balle est frappée à la fois, les autres suivent si elles sont percutées. */
interface Play { s: number; seg: Seg; r: SimResult; view: number; ev: number; /** dernier choc montré à l'instant exact du contact */ snap?: number; /** mon tir, pas encore confirmé : la dispersion est tirée par le serveur */ pend?: boolean; /** tir au-delà de la Précision : jusqu'où l'avancer sans réponse */ stop?: number; /** le calcul local diffère du serveur : sa position l'emporte à l'arrêt */ bad?: boolean }
/** Distance au centre de la cible, à l'échelle d'une vraie balle. */
export const cm = (d: number) => (d >= NOT_PLAYED ? 'pas joué' : d >= IN_WATER ? 'à l’eau' : (d * 0.3).toFixed(2).replace('.', ',') + ' cm');
/** Ce qui arrête le trait plein de la visée : un choc, une sortie de portail ou le bord du trou. */
/** Demi-largeur du trait jusqu'à la Précision : un quart du diamètre de la balle, d'un bord à l'autre. L'éventail part d'un tiers, sans marche. */
export const BEAM = 0.25 * BALL_R;
/** Longueur du trait de visée pour `n` % de force : elle grandit régulièrement, la même pour toutes les balles. Elle dit la puissance, pas l’endroit où la balle s’arrêtera. */
export const beamReach = (n: number) => BALL_R + (n < 100 ? 2.9 * n : 290 + 1.8 * (n - 100));
/** Du geste (points d'écran) au pourcentage : le même pour tout le monde. Un point vaut 0,3 % au départ et 0,75 % à 100 % ; plus de Force se tire plus loin, sans rendre le doigt nerveux. */
export const pull = (l: number) => l * (0.3 + 0.0011 * l);
/** Micro-tir : jusqu'à 40 %, le doigt parcourt deux fois plus ; le reste de la course mène au même maximum. */
export const finer = (u: number, f: number) => { const T = travel(f), a = travel(Math.min(40, f / 2)), L = u * T; return L < 2 * a ? pull(L / 2) : pull(a + ((L - 2 * a) * (T - a)) / (T - 2 * a)); };
/** L'inverse : la course du doigt pour un pourcentage. */
export const travel = (n: number) => (Math.sqrt(0.09 + 0.0044 * n) - 0.3) / 0.0022;
/** Énergie ressentie d'un tir, de 0 à 1 : sa vraie vitesse de départ, donc la Force de la balle autant que le geste. Règle le son, l'onde, les éclats et la vibration. */
export const energy = (P: Params, s: { dx: number; dy: number; mods?: number }) => Math.min(1, 0.12 + (0.88 * P.vmax * Math.hypot(s.dx, s.dy) * ((s.mods ?? 0) & 1 ? 1.25 : 1)) / 1000 / 1570);
const SHOCK = ['wall', 'stone', 'mover', 'rubber', 'candy', 'spring', 'hit'], CALM = matchMedia('(prefers-reduced-motion: reduce)');
const STOPS = ['wall', 'stone', 'rubber', 'candy', 'mover', 'hit', 'swap', 'portal', 'lip'];
const $ = (s: string) => document.querySelector(s) as HTMLElement;

export class Game {
  /** agrandissement des textes et du trait de visée sur un terrain affiché plus petit */ private u = 1; /** champs de Répulsion affichés, et leurs contacts ; ondes et spectres en cours */ private shields: { k: number; hits: Ripple[] }[] = []; private waves: { x: number; y: number; t: number; R?: number }[] = []; private wraiths: { x: number; y: number; t: number }[] = [];
  bg = $('#bg') as unknown as HTMLCanvasElement; fg = $('#fg') as unknown as HTMLCanvasElement; g = this.fg.getContext('2d')!; hud = $('#hud');
  v: View = { s: 1, ox: 0, oy: 0, w: 1, h: 1 }; dpr = 1; c: Course = course('potager'); scene = new Scene(this.c);
  m: Match | null = null; /** traces laissées sur le sol */ private marks: { x: number; y: number; X: number; Y: number; s: string; t: number }[] = []; /** dernière position pas encore montrée aux amis */ private owe = false; private elim: { x: number; y: number; t: number; c: string } | null = null; me = -1; gh: Ghost[] = []; play: Play | null = null; uid = ''; overlay = false;
  /** doigt qui pose la balle ; lumière du damier, et dernier toucher hors de la zone */ private drop: number | null = null; private lit = 0; private call = -1e9;
  aim: { id: number; x: number; y: number; /** dernier point pris en compte */ X?: number; Y?: number; dx: number; dy: number; p: number; ok: boolean; max: number; /** en deçà, relâcher annule le tir */ dead: number; /** le doigt a déjà quitté cette zone : ce n'est plus une simple pression */ far: boolean } | null = null; armed = new Set<number>(); sent = false; /** côté choisi pour Effet latéral */ private side = 1;
  /** une toile par balle, voir drawRoll */ private discs: object[] = [];
  /** rectangle du terrain visible sous le tableau de marque, en unités du terrain */ private see = [0, 0, W, H]; private last = 0; private begun = false; private hudKey = ''; fps = 60;
  /** appelé quand le terrain est prêt : la présentation s'efface */ intro: () => void = () => {}; private told = ''; private secs = 0;
  /** visée d'un autre joueur, reçue en direct */ private far: { s: number; x: number; y: number; tx: number; ty: number; mods: number; t: number } | null = null; private sentAim = { t: 0, x: 0, y: 0, m: 0, on: false };
  /** visée d'un adversaire virtuel : son tir est décidé, il l'ajuste jusqu'au moment de frapper */ private bot: { s: number; shot: Shot; from: number; side: number } | null = null;
  /** balles en train de tomber : leur finition, avec le tick de l'événement pour graine commune à tous les écrans */ private fins: { id: string; x: number; y: number; s: number; t: number }[] = []; /** une seule finition par balle et par manche, quoi que renvoie le réseau */ private feted = new Set<string>();
  /** petites scènes de contact avec un mur, une par choc */ private hops: { id: string; x: number; y: number; t: number; p: number; s: number }[] = [];
  private pvKey = ''; private pv: SimResult | null = null; /** tick de départ de ce calcul */ private pvAt = 0; private tags: { x: number; y: number; w: number }[] = []; /** recul du terrain après un choc, en pixels */ private jolt: [number, number] = [0, 0]; /** l'image se fige un instant sur un gros choc */ private hold = 0; /** éclair de départ d'un tir */ private dash: { x: number; y: number; t: number; p: number; k: number } | null = null; private rings: { x: number; y: number; t: number; p: number }[] = [];
  constructor() {
    addEventListener('resize', () => this.layout()); visualViewport?.addEventListener('resize', () => this.layout());
    const f = this.fg;
    f.addEventListener('pointerdown', (e) => this.down(e)); f.addEventListener('pointermove', (e) => this.move(e)); f.addEventListener('pointerup', (e) => this.up(e)); f.addEventListener('pointercancel', () => { this.aim = this.drop = null; }); f.addEventListener('contextmenu', (e) => e.preventDefault());
    for (const t of ['touchstart', 'touchmove']) f.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') this.aim = null; });
    this.fit(); for (const t of [200, 500, 900, 1500, 3000]) setTimeout(() => { if (innerHeight !== this.seen) { this.seen = innerHeight; this.layout(); } }, t); requestAnimationFrame((t) => this.frame(t));
  }
  /** dernière hauteur mesurée au lancement */ private seen = innerHeight;
  /** Heure de la partie : celle du serveur, ou celle du lecteur pendant un replay. */ private time() { return this.m?.film ? clk.now() : net.now(); }
  tick() { return this.m ? ((this.time() - this.m.t0) * HZ) / 1000 : (clk.now() * HZ) / 1000; }
  /** Même parcours, habillé pour cette manche : tous les joueurs, les spectateurs et les ralentis voient le même décor. */
  private dressed(id: string) { const m = this.m as (Match & { look?: [string[], number] }) | null, c = course(id); if (!m || m.courses[m.round] !== id || m.kind === 'daily') return natif(c); return skin(c, this.biome((m.look ?? [m.courses, m.round])[1])); }
  private biome(r: number) { const m = this.m as Match & { look?: [string[], number] }, l = m.look?.[0] ?? m.courses; return pickBiome(l[0] + (m.tour ? m.tour + m.leg : m.slots.map((s) => s.name).join()), r, l.map((x) => course(x))); }
  private zik: [string, number] = ['', -1];
  /** Morceau du désert pour cette rencontre, ou -1. Décidé une fois, sur la première manche. */
  air() { const m = this.m; if (!m) return -1; const k = m.id + m.courses[0]; if (this.zik[0] !== k) this.zik = [k, airDuDesert(m.id, m.kind === 'daily' ? biomeOf(natif(course(m.courses[0]))) : this.biome(0))]; return this.zik[1]; }
  show(id: string) { this.c = this.dressed(id); this.scene = new Scene(this.c); this.layout(); }
  /**
   * Hauteur de l'écran. Au lancement de l'appli installée, l'iPhone annonce une page trop courte (il lui manque la barre d'état), puis l'agrandit
   * si la racine demande tout l'écran : c'est le rôle de 100vh dans style.css. Il ne faut donc jamais figer la racine à la hauteur mesurée ici.
   * --vh : partie sûre, où tient l'interface. --full : tout l'écran, où vont les fonds, le terrain et les fenêtres. Leur écart entre dans --sb.
   */
  fit() {
    const h = innerHeight, r = document.documentElement, app = (navigator as any).standalone === true, gap = app && h > innerWidth && screen.height - h > 8, full = gap ? screen.height : h; r.classList.toggle('app', app); r.style.setProperty('--vh', h + 'px'); r.style.setProperty('--full', full + 'px'); r.style.setProperty('--gap', full - h + 'px'); r.classList.toggle('short', gap); return full;
  }
  layout() {
    const h = this.fit(); if (!this.m) return;
    const w = innerWidth, cs = getComputedStyle(document.documentElement), st = parseFloat(cs.getPropertyValue('--st')) || 0, sb = parseFloat(getComputedStyle(this.fg).scrollMarginBottom) || 0;
    // Le terrain occupe tout l'écran sous le tableau de marque.
    const top = st + (parseFloat(cs.getPropertyValue('--hh')) || 104), bot = sb + (this.m.film ? 74 : 6), X = this.c.outline.map((p) => p[0]), Y = this.c.outline.map((p) => p[1]), x0 = Math.min(...X) - 13, x1 = Math.max(...X) + 13, y0 = Math.min(...Y) - 13, y1 = Math.max(...Y) + 15, fw = w - 4, fh = h - top - bot, s = Math.min(fw / (ROOM[0] + 26), fh / (ROOM[1] + 28)); // la même échelle partout : balle, trou et distances gardent leur taille d'un terrain à l'autre
    this.u = Math.max(1, Math.min(1.5, Math.min(fw / 344, fh / 560) / s));
    this.v = { s, ox: w / 2 - (s * (x0 + x1)) / 2, oy: top + fh / 2 - (s * (y0 + y1)) / 2, w, h }; this.see = [-this.v.ox / s, (top - this.v.oy) / s, (w - this.v.ox) / s, (h - sb - this.v.oy) / s]; this.repos = { v: this.v, top, bas: h - sb }; if (this.cam) this.cadre();
    const d = devicePixelRatio || 1, k = Math.min(Math.max(d, this.c.target ? 2 : 1), 2.5); /* une cible est vue de plus près à l'arrivée : son fond reste net */ this.dpr = Math.min(d, 2);
    this.bg.width = w * k; this.bg.height = h * k; this.fg.width = w * this.dpr; this.fg.height = h * this.dpr;
    paintStatic(this.bg.getContext('2d')!, this.c, this.v, k); document.documentElement.style.setProperty('--edge', palOf(this.c).bg); document.documentElement.classList.add('course');
  }

  // ------------------------------------------------------------ arrivée du tie-break
  /** Vue normale du terrain, et les bords de l'écran laissés libres. */ private repos!: { v: View; top: number; bas: number };
  /** Une fois le tie-break fini, et seulement là, la vue s'approche de la cible pour montrer qui est le plus proche. */
  private cam: { t: number; l: { s: number; d: number; x: number; y: number; at: number; on?: boolean; /** étiquette, en pixels depuis la balle */ ex: number; ey: number; w: number }[]; win: number; gagne: number; fini?: boolean; z: number; tx: number; ty: number } | null = null;
  /** Lance l'arrivée. Renvoie l'instant où le gagnant est connu et la fin, en ms, ou null s'il n'y a rien à mesurer. */
  arrivee(r: RoundRes): { gagne: number; fin: number } | null {
    const m = this.m, l = r.order.filter((o) => o.d! < IN_WATER && m?.balls[o.s]); if (!m || !this.c.target || CALM.matches || document.hidden || !l.length) return null;
    const { pas, gagne, fin } = arrivee(l.length); this.aim = null; this.shut();
    this.cam = { t: clk.now(), win: r.win, gagne, z: 1, tx: 0, ty: 0, l: l.map((o, i) => ({ s: o.s, d: o.d!, x: m.balls[o.s].x, y: m.balls[o.s].y, ex: 0, ey: 0, w: 0, at: 1150 + (l.length - 1 - i) * pas + (i || l.length < 2 ? 0 : 320) })) }; this.cadre(); return { gagne, fin };
  }
  /** La cible et le gagnant toujours dans le cadre, puis le deuxième et ma balle s'ils tiennent sans trop reculer. */
  private cadre() {
    const q = this.cam!, { v, top, bas } = this.repos, [tx, ty] = this.c.target!, must = q.l.filter((o) => this.m!.slots[o.s].team === q.win), more = [q.l[0], q.l[1], q.l.find((o) => o.s === this.me)].filter((o) => o && !must.includes(o)) as typeof q.l, H1 = bas - top - 150, W1 = v.w - 90;
    const box = (l: typeof q.l) => { const X = [tx, ...l.map((o) => o.x)], Y = [ty, ...l.map((o) => o.y)], x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(2.3, W1 / (v.s * (x1 - x0 + 60)), H1 / (v.s * (y1 - y0 + 60))) }; };
    let pris = must, b = box(must); for (const o of more) { const n = box([...pris, o]); if (n.z >= 1.5) { pris = [...pris, o]; b = n; } } const z = Math.max(1, b.z), cl = (t: number, L: number) => Math.min(0, Math.max(L * (1 - z), t));
    q.z = z; q.tx = cl(v.w / 2 - (v.ox + v.s * b.x) * z, v.w); q.ty = cl((top + 70 + bas) / 2 - (v.oy + v.s * b.y) * z, v.h); this.etiquettes();
  }
  /** Place chaque étiquette au plus près de sa balle, sans cacher une balle, la couronne ni une autre étiquette. */
  private etiquettes() {
    const q = this.cam!, { v, top, bas } = this.repos, s = v.s * q.z, B = q.l.map((o) => [v.ox * q.z + q.tx + o.x * s, v.oy * q.z + q.ty + o.y * s, ((this.gh[o.s]?.r ?? BALL_R) + 4) * s]), roi = q.l.findIndex((o) => this.m!.slots[o.s].team === q.win), g = this.g;
    const pris = B.map(([x, y, r]) => [x - r, y - r, x + r, y + r]); if (roi >= 0) { const [x, y, r] = B[roi]; pris.push([x - 21, y - r - 32, x + 21, y - r]); } const libres = pris.length;
    for (const k of [roi, ...q.l.map((_, i) => i).filter((i) => i !== roi)]) {
      const o = q.l[k]; if (!o) continue; const [x, y, r] = B[k]; g.font = '850 13.5px Nunito Variable, sans-serif'; const a = g.measureText(o.s === this.me ? 'Toi' : this.m!.slots[o.s].name).width; g.font = 'italic 900 17px Kanit, sans-serif'; o.w = Math.max(a, g.measureText(cm(o.d)).width) / 2 + 9; let best = Infinity;
      for (let n = 0; n < 16; n++) for (let d = 0; d < 170; d += 12) {
        const A = Math.PI / 2 + (n * Math.PI) / 8, c = Math.cos(A), f = Math.sin(A), R = r + 5 + d + Math.min(Math.abs(c) < 0.01 ? 1e9 : o.w / Math.abs(c), Math.abs(f) < 0.01 ? 1e9 : 22 / Math.abs(f)), X = x + c * R, Y = y + f * R, e = [X - o.w - 3, Y - 25, X + o.w + 3, Y + 25]; if (e[0] < 6 || e[2] > v.w - 6 || e[1] < top + 92 || e[3] > bas - 6) { if (x > 0 && x < v.w && y > top + 92 && y < bas) continue; }
        const cost = d + n * 0.2 + pris.reduce((t, p, i) => t + Math.max(0, Math.min(e[2], p[2]) - Math.max(e[0], p[0])) * Math.max(0, Math.min(e[3], p[3]) - Math.max(e[1], p[1])) * (i < libres ? 1 : 2), 0); if (cost < best) { best = cost; o.ex = X - x; o.ey = Y - y; }
      }
      pris.push([x + o.ex - o.w, y + o.ey - 22, x + o.ex + o.w, y + o.ey + 22]);
    }
  }
  private filme() {
    const q = this.cam; if (!q) return; const u = Math.max(0, Math.min(1, (clk.now() - q.t - 220) / 850)), e = u * u * (3 - 2 * u), z = 1 + (q.z - 1) * e, tx = q.tx * e, ty = q.ty * e, { v, top, bas } = this.repos, s = v.s * z, ox = v.ox * z + tx, oy = v.oy * z + ty;
    this.v = { ...v, s, ox, oy }; this.see = [-ox / s, (top - oy) / s, (v.w - ox) / s, (bas - oy) / s]; this.bg.style.transformOrigin = '0 0'; this.bg.style.transform = `matrix(${z},0,0,${z},${tx},${ty})`;
  }
  /** Retour à la vue normale. */
  private large() { if (!this.cam) return; this.cam = null; this.bg.style.transform = ''; this.bg.style.transformOrigin = ''; const { v, top, bas } = this.repos, s = v.s; this.v = v; this.see = [-v.ox / s, (top - v.oy) / s, (v.w - v.ox) / s, (bas - v.oy) / s]; }
  /** Sous les balles : les rayons du gagnant et les traits jusqu'au centre. */
  private mesures(g: CanvasRenderingContext2D) {
    const q = this.cam; if (!q) return; const t = clk.now() - q.t, [tx, ty] = this.c.target!, px = 1 / this.v.s, W = t - q.gagne, gagnants = q.l.filter((o) => this.m!.slots[o.s].team === q.win);
    if (W > 0) for (const o of gagnants) {
      const k = Math.min(1, W / 380), R = 74 * px * k; g.save(); g.translate(o.x, o.y); const f = g.createRadialGradient(0, 0, 4 * px, 0, 0, R + 0.01); f.addColorStop(0, 'rgba(255,226,120,.95)'); f.addColorStop(0.45, 'rgba(255,196,60,.5)'); f.addColorStop(1, 'rgba(255,196,60,0)'); g.fillStyle = f; g.rotate(W / 2600);
      for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(R, -R * 0.13); g.lineTo(R, R * 0.13); g.fill(); } g.restore();
    }
    g.save(); g.lineCap = 'round'; for (const o of q.l) {
      const u = Math.min(1, (t - o.at) / 350); if (u <= 0) continue; if (!o.on) { o.on = true; sfx('drop', 0.5); buzz(8); } const e = 1 - (1 - u) ** 3, or = W > 0 && gagnants.includes(o), x = tx + (o.x - tx) * e, y = ty + (o.y - ty) * e;
      g.globalAlpha = W > 0 && !or ? 0.5 : 1; g.beginPath(); g.moveTo(tx, ty); g.lineTo(x, y); g.strokeStyle = '#12224f'; g.lineWidth = 7 * px; g.stroke(); g.strokeStyle = or ? '#ffd23f' : TEAM[this.m!.slots[o.s].team]; g.lineWidth = 4 * px; g.stroke();
    }
    if (W > 0) for (let k = 0; k < 2; k++) { const u = (W - k * 190) / 620; if (u > 0 && u < 1) for (const o of gagnants) { g.globalAlpha = 1 - u; g.strokeStyle = k ? '#ffd23f' : '#fff'; g.lineWidth = (1 - u) * 7 * px; g.beginPath(); g.arc(o.x, o.y, (14 + 90 * u) * px, 0, 7); g.stroke(); } } g.restore();
  }
  /** Au-dessus des balles : pseudos, distances qui défilent, et la couronne. */
  private verdict(g: CanvasRenderingContext2D) {
    const q = this.cam; if (!q) return; const m = this.m!, t = clk.now() - q.t, px = 1 / this.v.s, W = t - q.gagne;
    if (W > 0 && !q.fini) { q.fini = true; const moi = m.slots[this.me]?.team === q.win; sfx(moi || this.me < 0 ? 'level' : 'coin'); buzz(moi ? 45 : 15); for (const o of q.l) if (m.slots[o.s].team === q.win) this.scene.burst(o.x, o.y, 34, ['#ffd23f', '#fff6cf', '#ffffff', TEAM[q.win]], 230 * px * 1.6, 5 * px, 1.1, 120 * px); }
    for (const o of q.l) {
      const u = Math.min(1, (t - o.at) / 350); if (u <= 0) continue; const or = W > 0 && m.slots[o.s].team === q.win, pop = or ? 1 + 0.2 * Math.max(0, 1 - W / 260) : 0.6 + 0.4 * u, z = px * pop, a = o.s === this.me ? 'Toi' : m.slots[o.s].name, b = cm(o.d * (1 - (1 - u) ** 3)), r = (this.gh[o.s]?.r ?? BALL_R) + 2, w = o.w, x = o.x + o.ex * px, y = o.y + o.ey * px;
      if (Math.hypot(o.ex, o.ey) > r / px + w + 14) { g.globalAlpha = 0.9 * u; g.strokeStyle = or ? '#ffd23f' : '#fff'; g.lineWidth = 2 * px; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; }
      g.save(); g.translate(x, y); g.scale(z, z); g.globalAlpha = W > 0 && !or ? 0.85 : 1; g.textAlign = 'center'; g.fillStyle = or ? '#7a4300' : '#fff'; g.beginPath(); g.roundRect(-w - 2, -22, w * 2 + 4, 44, 12); g.fill(); g.fillStyle = or ? '#ffd23f' : TEAM[m.slots[o.s].team]; g.beginPath(); g.roundRect(-w, -20, w * 2, 40, 10); g.fill();
      g.fillStyle = or ? '#4a2600' : '#fff'; g.font = '850 13.5px Nunito Variable, sans-serif'; g.fillText(a, 0, -5); g.font = 'italic 900 17px Kanit, sans-serif'; g.fillText(b, 0, 13); g.restore();
      // La couronne tombe sur sa balle et rebondit une fois.
      if (or && o === q.l.find((k) => m.slots[k.s].team === q.win)) { const c = Math.max(0, W - 120) / 420, h = c < 0.6 ? 60 * (1 - (c / 0.6) ** 2) : c < 1 ? 9 * Math.sin(((c - 0.6) / 0.4) * Math.PI) : 0; if (W > 120) { g.save(); g.translate(o.x, o.y - r - (1 + h) * px); g.scale(px * 0.92, px * 0.92); g.rotate(Math.sin(W / 420) * 0.07); g.lineJoin = 'round'; g.beginPath(); g.moveTo(-17, 0); g.lineTo(-20, -21); g.lineTo(-9, -12); g.lineTo(0, -27); g.lineTo(9, -12); g.lineTo(20, -21); g.lineTo(17, 0); g.closePath(); g.lineWidth = 5; g.strokeStyle = '#12224f'; g.stroke(); g.fillStyle = '#ffd23f'; g.fill(); g.fillStyle = '#f39a17'; g.fillRect(-16.5, -5, 33, 5); g.fillStyle = '#fff'; for (const [X, Y] of [[-20, -21], [0, -27], [20, -21]]) { g.beginPath(); g.arc(X, Y, 3, 0, 7); g.fill(); } g.restore(); } }
    }
  }

  // ------------------------------------------------------------ messages du serveur
  /** Le terrain entre deux tirs : obstacles mobiles et balles qu'ils bousculent. */ private world: World | null = null; /** tick affiché quand aucun tir n'est en cours */ private vt = -1e9;
  /** Repart des positions que le serveur vient de donner. */
  rebase() { const m = this.m; this.world = m && this.c.movers && (m.phase as string) !== 'done' ? worldOf(m, this.c) : null; for (const g of this.gh) { g.under = false; g.drop = false; } }
  /** Saut dans le temps (replay) : rien à rattraper. */
  jump() { this.vt = -1e9; }
  /** Avance le terrain jusqu'à l'instant affiché, et y lit la place des balles. */
  private live(to: number) {
    const w = this.world, m = this.m!; if (!w) return; const loud = to - w.tick < 90; w.run(to, loud ? (e) => this.shove(e) : null);
    for (const q of w.bodies) { const b = m.balls[q.k], s = w.state(q); b.x = s.x; b.y = s.y; b.vx = s.vx; b.vy = s.vy; if (q.holed) { this.gh[q.k].drop = true; if (!loud) this.gh[q.k].sunk = 1; } if (!q.back) this.gh[q.k].under = false; else this.gh[q.k].under = true; }
  }
  private shove(e: SimEvent) { const i = e.b!, g = this.gh[i]; if (e.k === 'back') { g.pop = clk.now(); this.scene.burst(e.x, e.y, 8, ['#ffffff', '#bfefff'], 60, 1.8, 0.35); return; } if (e.k === 'mover') { const q = this.world!.of(i)!; g.hit = { t: clk.now(), a: Math.atan2(q.vy, q.vx), p: Math.min(1, e.v / 260) }; if (i === this.me) buzz(Math.round(8 + Math.min(20, e.v / 8))); } this.event(e, i); }
  /** Un obstacle pousse-t-il cette balle en ce moment ? */
  private shoved(i: number) { const q = this.world?.of(i); return !!q && (q.on || !!q.back || q.dead); }
  setMatch(m: Match, uid: string) {
    const same = this.m && this.m.id === m.id && this.m.round === m.round && this.m.t0 === m.t0, old = this.m, mine = m.slots.findIndex((s) => s.uid === uid);
    // Simple remise à jour pendant mon tour : ma visée et la place choisie restent en l'état.
    const keep = !!same && !!old && old.turn?.i === m.turn?.i && old.turn?.at === m.turn?.at && old.balls[mine]?.shots === m.balls[mine]?.shots && !old.balls[mine]?.place === !m.balls[mine]?.place; if (keep && m.balls[mine]?.place) { const o = old!.balls[mine] as Ball, b = m.balls[mine] as Ball; b.x = o.x; b.y = o.y; b.set = o.set; }
    // Un autre est en train de placer sa balle : une remise à jour ne la fait pas disparaître.
    if (same && old) m.balls.forEach((b, i) => { const o = old.balls[i] as Ball; if (i !== mine && b.place && o?.place && o.set) Object.assign(b, { x: o.x, y: o.y, set: true }); });
    this.m = m; this.uid = uid; this.me = mine; if (!keep) this.aim = null; this.far = this.bot = null; this.tune();
    if (!same) { this.large(); this.shut(); this.zones.clear(); if (old?.id !== m.id) this.log = []; this.armed.clear(); this.begun = false; this.scene.parts = []; this.marks = []; this.fins = []; this.hops = []; }
    const was = this.play, seg = m.balls.find((b) => b.seg)?.seg; // dernier tir : s'il était déjà à l'écran, il reprend là où il en était
    const again = !!same && !!was && !!seg && was.seg.shot.tick === seg.shot.tick && was.seg.x === seg.x && was.seg.y === seg.y; if (same && was && !again) this.flush(was);
    this.show(m.courses[m.round]); document.body.classList.add('playing'); this.hud.hidden = false; this.sent = false;
    this.play = null; this.told = '';
    // L'orientation des balles survit aux manches, aux tours et aux resynchronisations.
    const kept = old && old.id === m.id && this.gh.length === m.balls.length ? this.gh.map((g) => g.rot) : null;
    this.gh = m.balls.map((b, i) => ({ tr: null, x: b.x, y: b.y, rot: kept?.[i] ?? upright(), poses: [kept?.[i] ?? upright()], sx: 0, sy: 0, hit: null, mark: null, sunk: 0, puff: false, path: newPath(), flow: 0, dir: [0, 1], ox: 0, oy: 0, v: 0, a: 0 }));
    const i = m.balls.findIndex((b) => b.seg); if (i >= 0) { const p = this.start(i, m.balls[i].seg!, again ? was!.view : this.tick()); p.ev = again ? was!.ev : p.r.events.filter((e) => e.t < p.view).length; for (const e of p.r.events.slice(0, p.ev)) if (e.k === 'hole') this.hole(e, i, (p.view - e.t) / HZ); m.balls.forEach((b, k) => { if (b.fin !== null && b.fin < p.view) this.gh[k].sunk = 1; if (b.out && p.view > p.r.end) this.gh[k].puff = true; }); }
    this.rebase(); this.jump(); this.hudKey = ''; this.drawHud();
  }
  /** Prépare l'affichage d'un tir : même calcul que le serveur, balles percutées comprises. */
  private start(s: number, seg: Seg, view: number): Play {
    const m = this.m!, r = simulate(compile(this.c), seg.x, seg.y, seg.shot, m.slots[s].P, { record: true, others: aside(m.slots, seg), t: m.slots[s].team, home: seg.h, areas: seg.z });
    for (const g of this.gh) g.tr = null; const set = (k: number, t: Track) => { const g = this.gh[k]; g.tr = t; g.puff = false; g.sunk = 0; };
    set(s, { path: r.path, at: r.at, holed: r.holed, water: r.water, hit: true, x: r.x, y: r.y }); for (const o of r.others) set(o.k, o);
    return (this.play = { s, seg, r, view, ev: 0 });
  }
  /** Le tir affiché est-il fini, balles immobiles ? */
  get still() { return !this.play || this.play.view >= this.play.r.end; }
  /** Cartes déjà annoncées, et avis qui attendent leur tour. */
  private told2 = new Set<string>(); private cards: Played[] = []; private showing = 0; /** cartes jouées pendant la partie, la dernière en premier */ private log: Played[] = [];
  /** Une carte vient d'être jouée : un avis discret chez les autres. `n` : numéro du tir, pour n'annoncer qu'une fois une carte vue à la visée puis au tir. */
  private announce(s: number, ids: PowerId[], n?: number) {
    const m = this.m; if (!m) return; const key = (id: PowerId) => [m.id, m.round, s, n, id].join(); if (n !== undefined) { ids = ids.filter((id) => !this.told2.has(key(id))); for (const id of ids) this.told2.add(key(id)); } if (!ids.length) return;
    for (const id of ids) { const p = { s, id, name: s === this.me ? 'Toi' : m.slots[s].name, c: TEAM[m.slots[s].team] }; this.log.unshift(p); if (s !== this.me) this.cards.push(p); } if (this.log.length > 8) this.log.length = 8;
    if (n !== undefined && s !== this.me) sfx('power'); if (!this.showing) this.nextCard();
  }
  /** Cartes engagées dans un tir. */
  private announceShot(s: number, shot: Shot, n: number) { this.announce(s, this.m!.slots[s].powers.filter((id) => (POWERS[id].when === 'next' ? shot.mods & POWERS[id].mod : id === 'ancrage' ? shot.anchor !== undefined : shot.acts?.some((a) => a[1] === ACT[id]))), n); }
  private nextCard() {
    const c = this.cards.shift(), m = this.m; if (!c || !m) { this.showing = 0; paintNote(null, '', false, 0); return; }
    paintNote(c, pic(m.slots[c.s], c.c), this.away(c.s), this.log.indexOf(c)); this.showing = window.setTimeout(() => { $('#atv').firstElementChild?.classList.add('bye'); this.showing = window.setTimeout(() => this.nextCard(), 200); }, this.cards.length ? 1700 : 3000);
  }
  /** Du côté opposé à cette balle, pour ne pas la cacher : en bas si elle est en haut. */
  private away(i: number) { const g = this.gh[i], b = this.m?.balls[i], y = b?.out || b?.place || !g ? this.c.start[1] : g.y; return y * this.v.s + this.v.oy < innerHeight * 0.5; }
  private hush() { clearTimeout(this.showing); this.showing = 0; this.cards = []; this.told2.clear(); paintNote(null, '', false, 0); this.shut(); }

  // ------------------------------------------------------------ cartes : consulter, puis activer
  private card: CardView | null = null; /** endroit en cours de choix */ private spot: { k: number; id: PowerId; x?: number; y?: number; err: string | null } | null = null; private drag: number | null = null; private flyKey = ''; /** tir en cours, et côté des boutons : il ne change pas pendant ce tir */ private flySide = [-1, 0]; /** cartes déclenchées, en attente du serveur */ private flown = new Set<number>();
  /** toucher en attente : pastille d'effet sous le doigt */ private poke: { id: number; x: number; y: number; s: number; p: PowerId; left: string } | null = null; private badges: { x: number; y: number; r: number; s: number; id: PowerId; left: string }[] = [];
  private shut() { if (this.card || this.spot) { this.card = this.spot = null; this.drag = null; paintDock(null, false); } }
  private show2(v: CardView) { this.spot = null; this.card = { ...v, more: this.log.length > 0 && !v.list }; paintDock(this.card, this.away(Math.max(0, this.me))); }
  /** Pourquoi cette carte ne peut pas être activée maintenant ; vide si elle peut. */
  private bar(k: number): string {
    const m = this.m!, id = m.slots[this.me].powers[k], b = m.balls[this.me], q = POWERS[id]; if (m.tb) return 'Pas de carte au tie-break.'; if (b.uses[k] <= 0) { const e = this.etat(this.me, k); return e === 'prepa' ? 'En préparation : elle sera active à ton prochain tour.' : e === 'active' ? this.active(this.me).find((z) => z.id === id)?.left ?? 'Active en ce moment.' : 'Déjà utilisée dans ce match.'; } if (b.fin !== null) return 'Ta balle est rentrée.'; if (q.vs && !m.turn) return 'Cette carte ne sert que face à d’autres balles.';
    if (q.not && (q.not === 'colosse' ? b.fx?.col : [...this.armed].some((j) => m.slots[this.me].powers[j] === q.not))) return `Pas en même temps que ${POWERS[q.not].name}.`;
    if (q.when === 'now' && !this.mine()) return 'À activer à ton tour.'; return (id === 'colosse' || id === 'portail') && (b.place || b.out) ? 'Tire d’abord une fois.' : '';
  }
  /** Toucher une de mes cartes : elle s'affiche, rien de plus. */
  usePower(k: number) {
    const m = this.m; if (!m || this.me < 0) return; const id = m.slots[this.me].powers[k]; if (!id) return; if (this.card?.k === k && !this.card.list) { this.shut(); return; } const on = this.armed.has(k), note = on ? '' : this.bar(k); sfx('click'); this.aim = null; this.show2({ id, k, on, side: this.side, st: this.etat(this.me, k), can: !note, ...(note ? { note } : {}) });
  }
  /** Boutons du panneau et des avis. */
  dock(a: string) {
    const m = this.m; if (!m) return; const [w, v] = a.split(':'), c = this.card, k = this.spot?.k ?? c?.k ?? -1, id = this.me >= 0 ? m.slots[this.me].powers[k] : undefined; buzz(8);
    if (w === 'x') { this.shut(); sfx('click'); return; } if (w === 'hist') { this.show2({ list: this.log }); return; } if (w === 'h') { const p = (c?.list ?? this.log)[Number(v)]; if (p) this.show2({ id: p.id }); return; } if (!id) return;
    if (w === 'off') { this.armed.delete(k); this.shut(); sfx('click'); this.drawHud(); return; }
    const no = this.bar(k); if (no) { this.show2({ id, k, note: no, st: this.etat(this.me, k) }); sfx('error'); return; }
    if (w === 'spot') { this.card = null; this.spot = { k, id, err: null }; this.spotUi(); return; }
    if (w === 'ok') { const s = this.spot; if (s?.x !== undefined && !s.err) this.play1(k, id, [s.x, s.y!]); return; }
    if (w !== 'go') return; if (POWERS[id].when === 'next') { if (POWERS[id].pick) this.side = Number(v); this.armed.add(k); this.shut(); sfx('power'); this.pvKey = ''; this.drawHud(); } else if (POWERS[id].when === 'now') this.play1(k, id);
  }
  /** Demande l'activation : c'est le serveur qui vérifie, puis consomme. En cas de refus, la carte est gardée. */
  private play1(k: number, id: PowerId, to?: [number, number]) {
    const m = this.m; void net.ask('power', { slot: k, tick: Math.floor(this.tick()), ...(to ? { to } : {}) }).then((r) => { if (this.m?.id !== m?.id) return; if (r.error) { if (this.spot) { this.spot.err = r.error; this.spotUi(); } else this.show2({ id, k, note: r.error, st: this.etat(this.me, k) }); sfx('error'); } else { this.shut(); this.drawHud(); } });
  }
  private spotUi() { const s = this.spot!; paintSpot(s.id, s.x === undefined ? 'none' : s.err ? 'bad' : 'ok', s.x === undefined ? 'Touche l’endroit voulu' : s.err ?? 'Bon endroit. Confirme ou déplace.', this.away(s.y === undefined ? Math.max(0, this.me) : -1) || (s.y !== undefined && s.y * this.v.s + this.v.oy < innerHeight * 0.5)); }
  private aimSpot(px: number, py: number) { const s = this.spot!, [x, y] = this.at(px, py), m = this.m!, b = m.balls[this.me], on = !b.place && !b.out; s.x = Math.round(x); s.y = Math.round(y); s.err = s.id === 'portail' && !on ? 'Tire d’abord une fois.' : spotErr(this.c, s.id, s.x, s.y, { x: on ? b.x : -999, y: on ? b.y : -999, r: radius(b), balls: m.balls.flatMap((o, k) => (k !== this.me && !o.out && !o.place && o.fin === null ? [{ x: o.x, y: o.y, r: radius(o) }] : [])), areas: m.areas ?? [], tick: Math.floor(this.tick()) }); }
  /** Cartes que je peux déclencher maintenant : ma balle roule, et le serveur a confirmé le tir. */
  private flying() {
    const p = this.play, m = this.m!; let l: { k: number; id: PowerId }[] = []; if (p && p.s === this.me && !p.pend && !this.still && !m.tb && !m.film && !this.local && p.view < p.r.at - 2 && p.seg.shot.anchor === undefined) l = m.slots[this.me].powers.flatMap((id, k) => (POWERS[id].when === 'fly' && m.balls[this.me].uses[k] > 0 && !this.flown.has(k) ? [{ k, id }] : []));
    const key = l.map((e) => e.k).join() + (l.length ? p!.seg.shot.tick : ''); if (key === this.flyKey) return; this.flyKey = key; if (p && p.seg.shot.tick !== this.flySide[0]) this.flySide = [p.seg.shot.tick, p.r.x > this.c.outline.reduce((a, q) => a + q[0], 0) / this.c.outline.length ? 1 : 0]; paintFly(l, !!this.flySide[1]);
  }
  /** Joue une carte pendant que ma balle roule. L'effet se voit tout de suite ; le serveur refait le même calcul et fait autorité. */
  fly(k: number, side: number) {
    const p = this.play, m = this.m; if (!p || !m || p.s !== this.me || p.pend || this.still || this.flown.has(k)) return; const id = m.slots[this.me].powers[k], kind = ACT[id], g = p.seg.shot, t = Math.ceil(p.view) + 1, acts = g.acts ?? []; if (t >= p.r.at || (acts.length && t < acts.at(-1)![0])) return;
    const shot: Shot = kind ? { ...g, acts: [...acts, (POWERS[id].pick ? [t, kind, side] : [t, kind]) as Act] } : { ...g, anchor: t }, old = p.seg, ev = p.ev; this.flown.add(k); this.start(this.me, { ...old, shot }, p.view).ev = ev; buzz(14); if (!kind) sfx('anchor'); this.flying();
    void net.ask('power', { slot: k, tick: t, sd: side }).then((r) => { this.flown.delete(k); this.flyKey = '-'; if (!r.error || this.m !== m) return; const q = this.play; if (q?.seg.shot === shot) this.blend(() => { this.start(this.me, old, q.view).ev = ev; }); sfx('error'); });
  }
  /** Change le calcul du tir en cours sans que les balles sautent à l'écran. */
  private blend(f: () => void) {
    const at = this.gh.map((g) => [g.x, g.y]); f(); const p = this.play!; this.gh.forEach((g, k) => { const t = g.tr; if (!t) return; const i = Math.min(t.path.length / 2 - 1, Math.max(0, Math.round(p.view - p.seg.shot.tick))), ox = at[k][0] - t.path[i * 2], oy = at[k][1] - t.path[i * 2 + 1]; if (Math.hypot(ox, oy) < 90) { g.ox = ox; g.oy = oy; } });
  }
  onShot(q: any) {
    const m = this.m; if (!m) return; const wave = !!(q.seg.shot.mods & MODS.tide); if (wave) this.announce(q.s, ['raz']); else this.announceShot(q.s, q.seg.shot, q.balls[q.s].shots); if (q.areas) { if (q.areas.length) m.areas = q.areas; else delete m.areas; } if (q.s !== this.me || wave) this.shut(); if (q.s0 !== undefined) m.s0 = q.s0; const old = this.play, seg: Seg = q.seg, a = old?.seg.shot, b = seg.shot, same = !!old && old.s === q.s && a!.tick === b.tick && a!.dx === b.dx && a!.dy === b.dy && a!.mods === b.mods;
    const seen = this.world ? this.gh.map((g) => [g.x, g.y]) : null; m.balls = q.balls; m.turn = q.turn; m.w = q.w; this.far = this.bot = null; if (q.s === this.me) this.sent = false; this.rebase();
    if (old?.pend && old.s === q.s) return this.confirm(old, seg);
    if (old && !same && !old.pend) this.flush(old);
    if (same) { const was = JSON.stringify([a!.acts, a!.anchor]), T = was === JSON.stringify([b.acts, b.anchor]) ? Infinity : b.anchor ?? b.acts?.at(-1)?.[0] ?? Infinity; this.blend(() => { const p = this.start(q.s, seg, old!.view); p.ev = T === Infinity ? old!.ev : p.r.events.filter((e) => e.t < T && e.t <= p.view).length; }); this.verify(this.play!, q.s, q); this.drawHud(); return; }
    const p = this.start(q.s, seg, same ? old!.view : q.s === this.me && old?.s === q.s ? this.tick() : this.tick() - b.tick > 360 ? this.tick() : b.tick); if (same) p.ev = old!.ev; else if (seen && !old?.pend) this.gh.forEach((g, k) => { if (!g.tr || k === q.s) return; const X = seen[k][0] - g.tr.path[0], Y = seen[k][1] - g.tr.path[1]; if (Math.hypot(X, Y) < 60) { g.ox = X; g.oy = Y; } });
    if (!same && !wave) { const [dx, dy] = [b.dx, b.dy], f = energy(m.slots[q.s].P, b); this.kick(seg.x, seg.y, dx, dy, f, q.s); sfx('shot', f, 0.7); this.gh[q.s].hit = { t: clk.now(), a: Math.atan2(dy, dx), p: f }; delete this.gh[q.s].sit; }
    this.verify(p, q.s, q); this.drawHud();
  }
  /** Le serveur donne la direction réelle, dans la zone affichée. La balle est déjà partie : elle rejoint sa vraie trajectoire en douceur. */
  private confirm(old: Play, seg: Seg) {
    const at = this.gh.map((g) => [g.x, g.y]), p = this.start(old.s, seg, seg.shot.tick + Math.max(0, old.view - old.seg.shot.tick)); p.ev = p.r.events.filter((e) => e.t <= p.view).length; for (const e of p.r.events.slice(0, p.ev)) if (e.k === 'hole') this.hole(e, old.s, 0);
    this.gh.forEach((g, k) => { const t = g.tr; if (!t) return; const i = Math.min(t.path.length / 2 - 1, Math.max(0, Math.round(p.view - seg.shot.tick))), ox = at[k][0] - t.path[i * 2], oy = at[k][1] - t.path[i * 2 + 1]; if (Math.hypot(ox, oy) < 90) { g.ox = ox; g.oy = oy; } });
    this.verify(p, old.s, seg); this.drawHud();
  }
  private verify(p: Play, s: number, q: unknown) {
    const m = this.m!, bad = [[p.r.x, p.r.y], ...p.r.others.map((o) => [o.x, o.y])].some(([x, y], k) => { const o = p.r.others[k - 1], w = m.balls[o ? o.k : s]; return !o?.water && !o?.killed && !w.place && (x !== w.x || y !== w.y); });
    if (bad) { p.bad = true; (window as any).__desync = ((window as any).__desync ?? 0) + 1; console.warn('désynchronisation', q); }
  }
  onBall(q: any) { const m = this.m; if (!m) return; if (q.id) this.announce(q.s, [q.id]); m.balls = q.balls ?? m.balls; m.balls[q.s] = q.b; m.w = q.w; const g = this.gh[q.s]; g.tr = null; g.x = q.b.x; g.y = q.b.y; g.path = newPath(); if (q.s === this.me) { this.sent = false; this.play = null; for (const o of this.gh) o.tr = null; } this.rebase(); this.drawHud(); }
  /** Un obstacle a poussé une balle dans le trou. */
  onWorld(q: any) { const m = this.m; if (!m) return; const drop = this.gh.map((g) => g.drop); m.balls = q.balls; m.turn = q.turn; m.w = q.w; if (this.aim && m.turn?.i !== this.me) this.aim = null; this.rebase(); this.gh.forEach((g, k) => { if (drop[k]) g.drop = true; else if (m.balls[k].fin === q.w - 1) { g.tr = null; g.drop = true; this.hole({ t: q.w, x: m.balls[k].x, y: m.balls[k].y }, k); } }); this.drawHud(); }
  /** Une carte agit tout de suite : sur les balles posées, sur le chrono ou sur le terrain. */
  onCast(q: any) {
    const m = this.m; if (!m) return; const id = q.id as PowerId, was = m.balls[q.s], from = [this.gh[q.s].x, this.gh[q.s].y]; this.announce(q.s, [id]); m.balls = q.balls; if (q.w !== undefined) m.w = q.w; if (q.turn) m.turn = q.turn; if (q.areas) { if (q.areas.length) m.areas = q.areas; else delete m.areas; } const me = this.me, b = m.balls[q.s], g = this.gh[q.s];
    if (q.s === me && was.place && b.place) Object.assign(b, { x: was.x, y: was.y, set: (was as Ball).set }); // ma place choisie reste la mienne
    this.rebase(); this.pvKey = ''; const c = [POWERS[id].color, '#ffffff', cardTint(id)], puff = (x: number, y: number, n = 22) => { this.scene.burst(x, y, n, c, 140, 2.6, 0.7); this.rings.push({ x, y, t: clk.now(), p: 1 }); }, seen = (k: number) => !m.balls[k].out && !m.balls[k].place;
    if (id === 'colosse' || id === 'portail') { if (this.still) { this.play = null; for (const o of this.gh) o.tr = null; } if (id === 'portail') { puff(from[0], from[1], 16); g.x = b.x; g.y = b.y; g.ox = g.oy = 0; g.path = newPath(); g.pop = clk.now(); } puff(b.x, b.y, 16); }
    else if (id === 'confusion') m.balls.forEach((o, k) => { if (o.daze && seen(k)) puff(o.x, o.y); }); else if (POWERS[id].pick === 'spot') { const z = m.areas?.at(-1); if (z) puff(z.x, z.y); } else if (seen(q.s)) puff(b.x, b.y);
    for (const k of (q.stop ?? []) as number[]) { this.announce(k, ['contresort']); if (seen(k)) { this.scene.burst(m.balls[k].x, m.balls[k].y, 24, ['#ffe08a', '#ffffff', '#8b5cf0'], 150, 2.6, 0.7); this.rings.push({ x: m.balls[k].x, y: m.balls[k].y, t: clk.now(), p: 1.1 }); } sfx('contre'); }
    sfx(id); if (id === 'confusion' && m.balls[me]?.daze) buzz(60); else if (q.s === me) buzz(30); if (id === 'chronos') this.flash('+5 secondes'); this.drawHud();
  }
  /** Replay : l'atout armé se voit avant le tir, comme en direct. */
  preview(s: number, shot: Seg['shot']) { this.far = null; this.bot = { s, shot, from: this.tick() + 12, side: shot.dx & 1 ? 1 : -1 }; this.announceShot(s, shot, this.m!.balls[s].shots + 1); }
  /** Une balle vient d'être posée dans la zone de départ. */
  onPlaced(q: any) { const m = this.m; if (!m) return; const b = m.balls[q.s]; Object.assign(b, { x: q.x, y: q.y, prev: null }); delete b.place; delete b.out; m.turn = q.turn; if (q.w !== undefined) { m.w = q.w; q.balls.forEach((o: any, k: number) => { if (!o.out && !o.place && k !== q.s) Object.assign(m.balls[k], { x: o.x, y: o.y, vx: o.vx, vy: o.vy }); }); this.rebase(); } const g = this.gh[q.s]; if (q.sit?.length) { const at = this.tick(), late = Math.max(0, at + 24 - q.sit[0][2]); g.sit = q.sit.map(([x, y, t]: number[]) => [x, y, t + late]); g.tr = null; g.path = newPath(); g.seen = false; this.drawHud(); return; } if (g.seen && Math.hypot(g.x - q.x, g.y - q.y) < 90) { g.ox = g.x - q.x; g.oy = g.y - q.y; } g.tr = null; g.path = newPath(); this.scene.burst(q.x, q.y, 6, '#ffffff', 50, 1.8, 0.3); sfx('click'); this.drawHud(); }
  onSkip(q: any) { const m = this.m; if (!m) return; m.balls = q.balls; m.turn = q.turn; m.w = q.w; this.rebase(); if (q.s === this.me) { this.aim = null; this.sent = false; this.flash('Temps écoulé'); sfx('error'); } this.drawHud(); }
  onSlot(q: any) { const s = this.m?.slots[q.s]; if (!s) return; s.away = q.away ?? undefined; s.relay = q.relay; s.left = q.left; if (!s.away) { this.tune(); this.again(); } this.drawHud(); }
  onSay(q: any) { const m = this.m; if (!m) return; const i = q.s ?? m.slots.findIndex((s) => s.uid === q.uid); if (i >= 0) setTimeout(() => { if (this.m === m) { this.gh[i].say = { text: QUICK[q.i], t: clk.now() }; sfx('say'); } }, q.at ? Math.max(0, ((q.at - this.tick()) * 1000) / HZ) + 500 : 0); }
  onLive(q: any) {
    const m = this.m, d = q.d; if (!m?.turn || q.s === this.me || q.s !== m.turn.i || !m.slots[q.s]?.uid) return; if (!Array.isArray(d) || d.length !== 3 || !d.every(Number.isFinite)) { this.far = null; return; }
    if (d[2] === -1) { const b = m.balls[q.s]; if (b.place) this.put(q.s, d[0], d[1]); return; } // il place sa balle
    let [x, y] = d; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const f = this.far; this.far = f && f.s === q.s ? { ...f, tx: x, ty: y, mods: d[2] & 0xbfffff, t: clk.now() } : { s: q.s, x, y, tx: x, ty: y, mods: d[2] & 0xbfffff, t: clk.now() };
  }
  /** Le canal des visées en direct ne sert que si quelqu'un d'autre regarde : un autre joueur ou un spectateur. */
  private crowd() { const m = this.m!; return this.me < 0 || (m.eyes ?? 0) > 0 || m.slots.filter((s) => s.uid && !s.left && !s.away).length > 1; }
  private tune() { const m = this.m!; net.live(m.turn && m.phase !== 'done' && (this.crowd() || m.slots.filter((s) => s.uid && !s.left).length > 1) ? m.id : null); }
  onEyes(q: any) { const m = this.m; if (!m || m.id !== q.mid || m.eyes === q.n) return; m.eyes = q.n; this.tune(); this.again(); this.drawHud(); }
  /** Quelqu'un arrive ou revient : il ne connaît pas encore la place que je suis en train de choisir. */
  private again() { for (const t of [600, 1800]) setTimeout(() => { if (this.m && this.canPlace() && (this.m.balls[this.me] as Ball).set) this.owe = true; }, t); }
  onBotAim(q: any) { const m = this.m; if (m?.turn && m.slots[q.s] && q.shot) this.bot = { s: q.s, shot: q.shot, from: Math.max(this.tick() + 20, m.turn.at + 20, q.from ?? 0), side: q.shot.dx & 1 ? 1 : -1 }; if (this.bot?.shot === q.shot) this.announceShot(q.s, q.shot, m!.balls[q.s].shots + 1); }
  /** Envoie ma visée aux autres, au plus huit fois par seconde et seulement quand elle change. */
  private share() {
    const m = this.m!, a = this.aim, o = this.sentAim, t = performance.now(); if (!m.turn || !this.crowd()) return;
    const on = !!a?.ok; if (!on && !(this.armed.size && this.mine())) { if (o.on) { o.on = false; net.aim(this.me, null); } return; }
    // Une carte engagée se voit tout de suite chez les autres, même avant de viser.
    const x = on ? Math.round(a!.dx * a!.p * 1e5) / 1e5 : 0, y = on ? Math.round(a!.dy * a!.p * 1e5) / 1e5 : 0, k = this.mods(this.me); if (t - o.t < 125 || (o.on && x === o.x && y === o.y && k === o.m && t - o.t < 1500)) return;
    Object.assign(o, { t, x, y, m: k, on: true }); net.aim(this.me, [x, y, k]);
  }
  /** Mes amis voient ma balle bouger pendant que je la place. */
  private sharePlace(now = false) { const m = this.m!, b = m.balls[this.me], t = performance.now(); this.owe = false; if (!now && t - this.sentAim.t < 125) { this.owe = true; return; } if (!m.turn || !this.crowd()) return; this.sentAim.t = t; net.aim(this.me, [b.x, b.y, -1]); }
  close() { this.large(); this.hush(); net.live(null); $('#hurry').hidden = true; this.far = this.bot = null; this.m = null; this.aim = null; document.body.classList.remove('playing'); document.documentElement.classList.remove('course'); this.hud.hidden = true; rolling('grass', 0); }

  // ------------------------------------------------------------ visée
  private mine() { const m = this.m; if (!m || this.me < 0 || this.overlay || (m.phase as string) === 'between' || m.phase === 'done') return false; const b = m.balls[this.me], t = this.tick(); return b.fin === null && !this.sent && this.still && !this.shoved(this.me) && (m.turn ? m.turn.i === this.me && t >= m.turn.at - 1 : t >= b.rest - 1); }
  /** Ma balle peut-elle encore être déplacée dans la zone de départ ? C'est le tir qui confirme sa position. */
  canPlace() { return this.mine() && !!this.m!.balls[this.me].place; }
  canShoot() { return this.mine(); }
  private taken(s = this.me) { return this.field(s).map(([, x, y]): [number, number] => [x, y]); }
  /** Autres balles sur le terrain. Au départage, elles ne se touchent pas. */
  private field(s = this.me): Mark[] { const m = this.m!; return m.turn && !m.tb ? m.balls.flatMap((b, k): Mark[] => (k !== s && !b.out && b.fin === null ? [mark(k, b)] : [])) : []; }
  /** Balle posée sur l'eau : le dernier endroit sec, où elle revient si elle coule. */
  private home(b: { x: number; y: number; land?: [number, number] }) { return b.land && surfaceAt(this.c, b.x, b.y) === 'water' ? { h: b.land } : {}; }
  /** Course du doigt pour la pleine puissance, à partir de cette hauteur d'écran : jamais plus que la place disponible. */
  /** Course du doigt (zone neutre comprise) jusqu'à la force maximale. Un geste commencé tout en bas de l'écran se resserre un peu, jamais au point de devenir brusque. */
  span(y: number) { const m = this.m!, f = forceOf((m.slots[this.me] ?? m.slots[0]).P.vmax), L = Math.min(this.v.w * 0.66, travel(f)); return 18 + L * Math.max(0.5, Math.min(1, (this.v.h - y - 32) / L)); }
  /** Refus visible : la ligne du joueur en cours secoue la tête. */
  private nope() { const e = document.querySelector<HTMLElement>('#turn'); e?.classList.remove('no'); void e?.offsetWidth; e?.classList.add('no'); }
  /** Ma balle attend-elle encore d'être posée ? Elle n'apparaît qu'au toucher ; elle reste ensuite déplaçable jusqu'au tir. */
  get waiting() { return this.canPlace() && !(this.m!.balls[this.me] as Ball).set; }
  /** Amène une balle à cet endroit de la zone de départ, ou au plus près. Elle glisse si elle y était déjà, sinon elle apparaît. */
  private put(i: number, x: number, y: number): boolean {
    const b = this.m!.balls[i] as Ball, q = teeClamp(this.c, x, y, this.taken(i)), g = this.gh[i]; if (b.set && q[0] === b.x && q[1] === b.y) return false;
    if (b.set) { g.ox += b.x - q[0]; g.oy += b.y - q[1]; } else { g.ox = g.oy = 0; g.x = q[0]; g.y = q[1]; g.tr = null; g.path = newPath(); this.scene.burst(q[0], q[1], 6, '#ffffff', 50, 1.8, 0.3); }
    [b.x, b.y] = q; b.set = true; return true;
  }
  /**
   * Avant tout, le premier toucher dans la zone de départ y pose la balle, qui suit le doigt jusqu'à ce qu'il se lève. Ensuite, un seul geste commencé
   * n'importe où sur le terrain : glisser vise et règle la force, relâcher tire. Une simple pression dans la zone déplace encore la balle, jusqu'au
   * premier tir. Un deuxième doigt annule.
   */
  /** appelé à chaque image pendant un replay */ beat: (() => void) | null = null;
  /** Pendant un replay, toucher l'écran passe au tir suivant. */ nextShot: (() => void) | null = null;
  /** tutoriel : reçoit les tirs à la place du serveur */ local: ((seg: Seg) => void) | null = null;
  private down(e: PointerEvent) {
    if (this.aim?.id === -7) this.aim = null; /* visée de démonstration */ if (this.m?.film && !this.local) { e.preventDefault(); this.nextShot?.(); return; }
    e.preventDefault(); if (this.aim) { this.aim = null; return; } const m = this.m; if (!m) return;
    if (this.spot) { if (this.mine()) { this.drag = e.pointerId; try { this.fg.setPointerCapture(e.pointerId); } catch { /* pointeur synthétique */ } this.aimSpot(e.clientX, e.clientY); } return; }
    { const [x, y] = this.at(e.clientX, e.clientY), z = this.badges.find((q) => Math.hypot(q.x - x, q.y - y) < q.r + 9 / this.v.s); this.poke = z ? { id: e.pointerId, x: e.clientX, y: e.clientY, s: z.s, p: z.id, left: z.left } : null; if (!z) this.shut(); }
    if (!this.canShoot()) { if (m.phase === 'play' && m.turn && m.turn.i >= 0 && m.turn.i !== this.me && this.me >= 0) this.nope(); return; }
    $('#flash').classList.remove('on'); try { this.fg.setPointerCapture(e.pointerId); } catch { /* pointeur synthétique */ }
    if (this.waiting) {
      const [x, y] = this.at(e.clientX, e.clientY); if (!inTee(this.c, x, y, 16 / this.v.s)) { this.call = clk.now(); return; } // ailleurs : le damier insiste un peu
      this.drop = e.pointerId; this.put(this.me, x, y); sfx('click'); buzz(6); this.sharePlace(true); return;
    }
    this.aim = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, p: 0, ok: false, max: this.span(e.clientY), dead: this.canPlace() ? 18 : 12, far: false };
  }
  /** Pression simple : la balle vient sous le doigt si c'est dans la zone de départ (ou juste au bord). */
  private tap(px: number, py: number) {
    const [x, y] = this.at(px, py); if (!this.canPlace() || !inTee(this.c, x, y, 16 / this.v.s) || !this.put(this.me, x, y)) return; sfx('click'); buzz(6); this.sharePlace(true);
  }
  /** Point du terrain sous le doigt. */
  private at(px: number, py: number): [number, number] { return [(px - this.v.ox) / this.v.s, (py - this.v.oy) / this.v.s]; }
  private move(e: PointerEvent) {
    if (this.drag === e.pointerId) { if (this.spot) this.aimSpot(e.clientX, e.clientY); return; } if (this.poke && Math.hypot(e.clientX - this.poke.x, e.clientY - this.poke.y) > 9) { this.poke = null; this.shut(); }
    if (this.drop === e.pointerId) { if (this.canPlace() && this.put(this.me, ...this.at(e.clientX, e.clientY))) this.sharePlace(); return; }
    const a = this.aim; if (!a || a.id !== e.pointerId) return;
    // La visée est exactement sous le doigt : aucun lissage, aucun retard.
    const x = a.x - e.clientX, y = a.y - e.clientY, l = Math.hypot(x, y), was = Math.round(a.p * 10);
    a.X = e.clientX; a.Y = e.clientY; a.ok = l > a.dead; if (!a.ok) { a.p = 0; return; } a.far = true; const u = Math.min(1, (l - a.dead) / (a.max - a.dead)), P = aimP(this.m!.slots[this.me].P, this.m!.balls[this.me]), top = P.vmax, f = forceOf(top), t = u === 1 ? 1 : speedOf(this.fine() ? finer(u, f) : pull(u * travel(f))) / top, open = spread(P, a.p) > 0;
    a.p = Math.max(speedOf(1) / top, t); a.dx = x / l; a.dy = y / l; if (open !== spread(P, a.p) > 0) buzz(9); // le doigt sent passer sa Précision
    if (Math.round(a.p * 10) !== was) { sfx('aim', a.p); buzz(a.p === 1 ? 14 : 4); }
  }
  /** Micro-tir prêt : les petites forces se dosent deux fois plus finement. */
  private fine() { return [...this.armed].some((k) => this.m!.slots[this.me].powers[k] === 'microtir'); }
  private shotFor(): Shot { const a = this.aim!; let dx = grain(a.dx * a.p * 1000), dy = grain(a.dy * a.p * 1000), mods = 0; for (const k of this.armed) mods |= modOf(this.m!.slots[this.me].powers[k], this.side); mods |= this.own(this.me); return { tick: Math.floor(this.tick()), dx, dy, mods }; }
  private up(e: PointerEvent) {
    if (this.drag === e.pointerId) { this.drag = null; if (this.spot) this.spotUi(); return; } if (this.poke?.id === e.pointerId) { const z = this.poke; this.poke = null; this.aim = null; this.show2({ id: z.p, left: z.left }); sfx('click'); return; }
    if (this.drop === e.pointerId) { this.drop = null; if (this.canPlace()) this.sharePlace(true); return; }
    const a = this.aim; if (!a || a.id !== e.pointerId) return; if (a.X === undefined || Math.hypot(e.clientX - a.X, e.clientY - a.Y!) > 7) this.move(e); /* un doigt qui se lève glisse de quelques points : le tir reste celui qu'on voyait */ if (!a.ok || !this.canShoot()) { this.aim = null; if (!a.far) this.tap(a.x, a.y); return; }
    if (this.tick() < 0) { this.aim = null; this.flash('Attends le départ !'); return; }
    const m = this.m!, b = m.balls[this.me], shot = this.shotFor(); shot.tick = Math.max(shot.tick, m.turn ? m.turn.at : b.rest, this.world?.tick ?? 0); this.live(shot.tick); this.aim = null; const at = b.place ? teeClamp(this.c, b.x, b.y, this.taken()) : null;
    if (this.local) { if (at) { [b.x, b.y] = at; delete b.place; delete b.out; } const f = energy(m.slots[this.me].P, shot); buzz(Math.round(6 + 24 * f)); this.local({ x: b.x, y: b.y, shot, o: [], ...this.home(b) }); return; }
    if (!net.up) { this.flash('Reconnexion…'); return; }
    if (at) { [b.x, b.y] = at; delete b.place; delete b.out; prefs.shots++; if (prefs.shots < 6) savePrefs(); } if (!m.turn) m.s0 ??= shot.tick;
    // Prédiction : la balle part tout de suite. Le serveur recalcule le même tir et fait autorité.
    this.shut(); const f0 = flags(b), exact = !spread(aimP(m.slots[this.me].P, b), Math.hypot(shot.dx, shot.dy) / 1000), p = this.start(this.me, { x: b.x, y: b.y, shot, o: this.field(), ...this.home(b), ...(f0 ? { f: f0 } : {}), ...(m.areas ? { z: m.areas } : {}) }, this.tick()); this.sent = true;
    p.pend = true; if (!exact) { const e = p.r.events.find((q) => q.k === 'hole' || q.k === 'splash'); if (e) p.stop = e.t - 3; }
    net.send('shoot', { dx: shot.dx, dy: shot.dy, tick: shot.tick, pw: [...this.armed], sd: this.side, ...(at ? { at } : {}) }); this.armed.clear(); const f = energy(m.slots[this.me].P, shot); sfx('shot', f); buzz(Math.round(6 + 24 * f)); this.gh[this.me].hit = { t: clk.now(), a: Math.atan2(shot.dy, shot.dx), p: 0.3 + 0.7 * f }; this.kick(b.x, b.y, shot.dx, shot.dy, f, this.me); this.drawHud();
    setTimeout(() => { if (this.sent && this.m === m) void net.ask('sync').then((r) => { if (this.sent && r.match) this.setMatch(r.match, this.uid); }); }, 2500);
  }
  /** Frappe : onde au sol, éclats projetés vers l'arrière, d'autant plus vifs que le tir est fort. */
  private kick(x: number, y: number, dx: number, dy: number, p: number, k: number) {
    const l = Math.hypot(dx, dy) || 1; this.rings.push({ x, y, t: clk.now(), p: 0.2 + p * 1.1 }); const n = Math.round(3 + p * 18); this.dash = { x, y, t: clk.now(), p, k }; this.push(-dx / l, -dy / l, p);
    for (let i = 0; i < n; i++) { const a = Math.atan2(-dy / l, -dx / l) + (Math.random() - 0.5) * 1.5, v = (50 + Math.random() * 190) * (0.35 + p), t = 0.22 + Math.random() * 0.25; this.scene.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: t, max: t, r: 1.1 + Math.random() * 1.4, c: i % 3 ? '#ffffff' : '#fff0a8', g: 0 }); }
  }
  /** Le terrain encaisse : quelques pixels de recul dans le sens du choc, seulement s'il est fort. */
  private push(x: number, y: number, p: number) { if (CALM.matches || p < 0.4) return; const k = (p - 0.3) * 5; this.jolt = [this.jolt[0] * 0.5 + x * k, this.jolt[1] * 0.5 + y * k]; }
  private shake(dt: number) {
    const j = this.jolt; if (this.cam) { j[0] = j[1] = 0; this.fg.style.transform = ''; return; } if (!j[0] && !j[1]) return; const k = Math.exp(-dt * 17); j[0] *= k; j[1] *= k; if (Math.abs(j[0]) + Math.abs(j[1]) < 0.12) j[0] = j[1] = 0;
    const t = j[0] || j[1] ? `translate3d(${j[0].toFixed(2)}px,${j[1].toFixed(2)}px,0)` : ''; this.fg.style.transform = this.bg.style.transform = t;
  }
  /** Éclair de départ : une traînée claire étirée derrière la balle, qui s'éteint en un clin d'œil. */
  private streak(g: CanvasRenderingContext2D) {
    const d = this.dash; if (!d) return; const u = (clk.now() - d.t) / (90 + 130 * d.p), q = this.gh[d.k]; if (u >= 1 || !q) { this.dash = null; return; }
    const X = q.x - d.x, Y = q.y - d.y, l = Math.hypot(X, Y); if (l < 4 || l > 420 || this.play?.s !== d.k || this.play.r.events.some((e) => SHOCK.includes(e.k) && e.t < this.play!.view)) return;
    const w = BALL_R * (0.45 + 0.6 * d.p) * (1 - u), nx = (-Y / l) * w, ny = (X / l) * w, f = g.createLinearGradient(d.x, d.y, q.x, q.y); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(1, `rgba(255,255,255,${(0.25 + 0.5 * d.p) * (1 - u)})`); g.fillStyle = f; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(q.x + nx, q.y + ny); g.lineTo(q.x - nx, q.y - ny); g.fill();
  }
  flash(t: string) { const e = $('#flash'); e.textContent = t; e.classList.toggle('long', t.length > 7); e.style.setProperty('--k', String(Math.max(6, 136 / t.length))); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }

  // ------------------------------------------------------------ boucle d'affichage
  private frame(t: number) {
    requestAnimationFrame((n) => this.frame(n)); const real = Math.min(0.05, (t - this.last) / 1000 || 0.016), dt = real * clk.speed(), d = ((t - this.last) / 1000) * HZ * clk.speed(); /* temps vraiment écoulé, en ticks : une image en retard ne ralentit ni n'accélère la balle */ this.last = t; if (document.hidden) return; this.fps += (1 / real - this.fps) * 0.05; this.beat?.();
    this.filme(); const g = this.g, v = this.v, time = clk.now() / 1000, k = this.dpr; this.tags.length = 0; let tick = this.tick(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.fg.width, this.fg.height); g.setTransform(v.s * k, 0, 0, v.s * k, v.ox * k, v.oy * k);
    const m = this.m; this.shake(dt); if (!m) return; const p = this.play, now = tick;
    if (p) {
      const was = p.view;
      // La balle avance toujours à sa vitesse réelle, que le serveur ait déjà répondu ou non : ni frein en l'attendant, ni rattrapage ensuite.
      // Un tir exact est le même des deux côtés ; au-delà de sa Précision seulement, on attend la réponse au bord du trou ou de l'eau.
      if (p.pend) p.view = Math.min(p.view + d, p.stop ?? p.r.end - 0.01);
      else p.view = m.film ? (tick - p.view > 360 ? tick : Math.min(tick, p.view + d)) : p.view + d;
      if (t < this.hold) p.view = was;
      while (p.ev < p.r.events.length && p.r.events[p.ev].t <= p.view) {
        const e = p.r.events[p.ev++]; this.event(e, p.s);
        // Rebond net : cette image montre la balle exactement au contact, jamais « presque » contre le mur. Un gros choc entre balles se savoure un instant de plus.
        if (SHOCK.includes(e.k) && e.v > 90 && e.t > (p.snap ?? -1)) { p.snap = e.t; p.view = e.t + (e.k === 'hit' ? 1 : 0); if (e.k !== 'hit') this.gh[e.b ?? p.s].touch = [e.x, e.y]; else if (e.v > 260 && !CALM.matches) this.hold = t + 16 + 42 * Math.min(1, e.v / 1300); break; }
      }
      // Pendant le tir d'un autre, les obstacles sont montrés à l'instant du tir : ce que la balle touche est bien là où on le voit.
      if (p.view < p.r.end) tick = p.view;
    }
    // Entre deux tirs, le terrain continue de vivre ; après le tir d'un autre, il rattrape l'heure réelle en douceur.
    if (p && !this.still) this.vt = p.view; else if (this.world) { const lag = tick - this.vt; this.vt = lag > 360 || lag < 0 ? tick : Math.min(tick, this.vt + d * (lag > d + 3 ? 1.22 : 1)); tick = this.vt; this.live(Math.ceil(tick)); }
    this.scene.under(g, tick, time); this.glow(g, time, dt); this.ground(g); this.areas(g, time, dt); this.flying(); this.states();
    const items = this.gh.map((q, i) => ({ q, i, ...this.advance(q, i, dt) })), near = compile(this.c).holes.some(([x, y]) => items.some((o) => o.vis && Math.hypot(o.x - x, o.y - y) < 46));
    if (this.aim && !this.canShoot()) this.aim = null; if (this.owe) { if (this.canPlace()) this.sharePlace(); else this.owe = false; }
    const top = items.reduce((a, o) => (o.vis && o.q.v > a.v ? o.q : a), { v: 0, x: 0, y: 0 } as Ghost); rolling(top.v > 8 ? surfaceAt(this.c, top.x, top.y) : 'grass', top.v);
    items.sort((a, b) => Number(a.i === this.me) - Number(b.i === this.me));
    this.rings = this.rings.filter((r) => { const u = (clk.now() - r.t) / 260; if (u >= 1) return false; g.globalAlpha = (1 - u) * 0.85; g.strokeStyle = '#fff'; g.lineWidth = 3 * (1 - u) + 0.6; g.beginPath(); g.arc(r.x, r.y, 5 + u * (12 + 22 * r.p), 0, 7); g.stroke(); g.globalAlpha = 1; return true; });
    this.hops = this.hops.filter((h) => { const u = (clk.now() - h.t) / 1000; if (u < 0 || u >= bounceLasts(ballOf(h.id))) return false; return drawBounce(g, ballOf(h.id), h.x, h.y, BALL_R, u, h.s, h.p); }); g.globalAlpha = 1;
    this.mesures(g); this.powers(g, items, time, dt); this.streak(g); for (const o of items) drawTrail(g, ballOf(m.slots[o.i].ball), o.q.path, BALL_R, clk.now() / 1000); // sous toutes les balles
    this.scene.sky(g, time, this.see);
    for (const o of items) if (o.vis) this.drawOne(g, o, time);
    this.above(g, items, time); if (this.elim) this.skull(g);
    this.scene.over(g, tick, time, near || !!this.aim); this.fins = this.fins.filter((f) => { const b = ballOf(f.id), u = (clk.now() - f.t) / 1000; if (u >= lasts(b)) return false; drawFinish(g, b, f.x, f.y, HOLE_R, u, f.s, (f.y - this.see[1]) / HOLE_R); return true; }); if (!this.cam) this.names(g, items, dt); this.scene.particles(g, dt); this.verdict(g);
    this.effects(g, items); if (this.spot) this.target(g, time);
    this.aims(g, dt); // en dernier : la visée passe au-dessus du terrain, des obstacles et des balles
    for (const o of items) if (o.q.say && clk.now() - o.q.say.t < 2600) this.bubble(g, o.x, o.y - 27, o.q.say.text, TEAM[m.slots[o.i].team]);
    this.clock(now);
  }
  /** Un adversaire virtuel pose sa balle : elle apparaît à son heure, et glisse s'il se ravise. */
  private seat(q: Ghost, i: number) {
    const now = this.tick(), l = q.sit!; while (l.length && now >= l[0][2]) { const [x, y] = l.shift()!; if (q.seen) { q.ox += q.x - x; q.oy += q.y - y; sfx('click', 0.5, 0.5); } else { q.ox = q.oy = 0; q.pop = clk.now(); this.scene.burst(x, y, 8, ['#ffffff', TEAM[this.m!.slots[i].team]], 60, 1.8, 0.35); sfx('drop'); } q.x = x; q.y = y; q.seen = true; (q as Ghost & { base?: number[] }).base = [x, y]; }
    if (!l.length) delete q.sit;
  }
  private ko(x: number, y: number, i: number) { this.elim = { x, y, t: clk.now(), c: TEAM[this.m!.slots[i].team] }; sfx('mort'); buzz(60); this.scene.burst(x, y, 30, ['#ff3b30', '#ffb02e', '#2b2a33'], 210, 4.5, 0.9, 60); if (i === this.me) this.flash('Éliminé !'); }
  private dies(p: Play, i: number) { return doomed(this.m!, p.s, p.r, (k) => this.safe(p, k)).includes(i); }
  /** Sous Bouclier au moment de ce tir : au tour suivant, il a pu s'éteindre. */
  private safe(p: Play, k: number) { return !!((p.seg.o?.find((z) => z[0] === k)?.[3] ?? 0) & 64); }
  private advance(q: Ghost, i: number, dt: number) {
    if (q.sit) this.seat(q, i); if (q.sit) { const b = (q as Ghost & { base?: number[] }).base, s = !!q.seen; if (!s || !b) return { x: q.x, y: q.y, vis: false }; }
    const m = this.m!, b = m.balls[i], p = this.play, t = q.tr, mine = m.turn?.i === i && this.still && m.phase === 'play' && this.tick() >= m.turn.at - 6; let x = b.x, y = b.y; if (q.sit) [x, y] = (q as Ghost & { base?: number[] }).base as [number, number]; const there = b.place ? !!(b as Ball).set : true; let vis = b.fin === null && there && (!b.out || mine);
    if (t && p) {
      const n = t.path.length / 2 - 1, f = Math.max(0, p.view - p.seg.shot.tick), k = Math.min(n, Math.floor(f)), k2 = Math.min(n, k + 1), u = f - Math.floor(f), ax = t.path[k * 2], ay = t.path[k * 2 + 1], bx = t.path[k2 * 2], by = t.path[k2 * 2 + 1], jump = Math.hypot(bx - ax, by - ay) > 26, end = p.view >= p.r.end;
      x = jump ? bx : ax + (bx - ax) * u; y = jump ? by : ay + (by - ay) * u; vis = true;
      if (p.view >= t.at) { if (t.holed) { q.sunk = Math.min(1, q.sunk + dt * 5); vis = q.sunk < 1; }
        else if (t.killed) { vis = false; if (!q.puff) { q.puff = true; this.wraiths.push({ x, y, t: clk.now() }); sfx('kill'); buzz(60); this.scene.burst(x, y, 26, ['#8b45e6', '#d6beff', '#1c0a33'], 150, 3, 0.9); if (i === this.me) this.flash('Éliminé !'); } }
        else if (t.water && i !== p.s && this.dies(p, i)) {
          // Poussée dans l'eau ou dans le vide, et sa place est prise par un adversaire : éliminée, elle repartira de la zone de départ.
          vis = false; if (!q.puff) { q.puff = true; this.ko(x, y, i); }
        } else if (t.water) { vis = p.view >= p.r.end - 12; if (vis) { x = t.x; y = t.y; } } }
      // Il a pris la place d'une balle sous Bouclier : c'est lui qui est éliminé, une fois les balles arrêtées.
      const lost = p.view >= p.r.end - 12 && !t.water && !t.holed && !t.killed && this.dies(p, i);
      if (lost) { vis = false; if (!q.puff) { q.puff = true; for (const o of p.r.others) { if (!o.water || !this.safe(p, o.k) || m.slots[o.k].team === m.slots[i].team || Math.hypot(o.x - x, o.y - y) >= 2 * BALL_R) continue; this.announce(o.k, ['bouclier']); if (o.k === this.me) this.flash('Protégé !'); this.rings.push({ x: o.x, y: o.y, t: clk.now(), p: 1.1 }); } sfx('contre'); this.ko(x, y, i); } }
      if (q.touch) { [x, y] = q.touch; q.touch = undefined; }
      if (end && (t.killed || lost)) { x = b.x; y = b.y; vis = mine && there; } else if (end && t.water) { x = b.x; y = b.y; if (b.out || !there) vis = mine && there; } else if (end && p.bad && b.fin === null) { x = b.x; y = b.y; } // le serveur a toujours raison
    }
    const w = this.still && !q.sit ? this.world?.of(i) : undefined;
    if (w) { const u = Math.max(0, Math.min(1, this.vt - this.world!.tick + 1)), X = w.x - w.px, Y = w.y - w.py, l = Math.hypot(X, Y); x = b.x; y = b.y; if (w.holed) { q.sunk = Math.min(1, q.sunk + dt * 5); vis = q.sunk < 1; } else { vis = !q.under; if (l < 26) { x = w.px + X * u; y = w.py + Y * u; } } }
    else if (q.drop && this.still) { q.sunk = Math.min(1, q.sunk + dt * 5); vis = q.sunk < 1; }
    if (q.ox || q.oy) { const k = Math.exp(-dt * Math.min(14, Math.max(3, 200 / Math.hypot(q.ox, q.oy)))); q.ox *= k; q.oy *= k; if (Math.abs(q.ox) + Math.abs(q.oy) < 0.15) q.ox = q.oy = 0; x += q.ox; y += q.oy; }
    q.air = 0; if (t && p) for (const e of p.r.events) if (e.k === 'leap' && (e.b ?? p.s) === i && p.view >= e.t && p.view < e.t + e.v) { const u = (p.view - e.t) / e.v; q.air = 4 * u * (1 - u); }
    if (t && p) for (const e of p.r.events) if (e.k === 'saut' && (e.b ?? p.s) === i && p.view >= e.t) { const end = p.r.events.find((z) => z.k === 'land' && z.t > e.t && (z.b ?? p.s) === i)?.t ?? e.t + e.v, u = (p.view - e.t) / Math.max(1, end - e.t); if (u < 1) q.air = 2.2 * u * (1 - u); }
    const step = Math.hypot(x - q.x, y - q.y), zone = !!t && vis && step > 0.2 ? flowAt(this.c, x, y) : null;
    q.flow += ((zone ? 1 : 0) - q.flow) * Math.min(1, dt * 9); if (zone) { q.dir = zone.dir; if (Math.random() < dt * 26) { const [dx, dy] = zone.dir, k = (Math.random() - 0.5) * 16; this.scene.parts.push({ x: x - dy * k - dx * 6, y: y + dx * k - dy * 6, vx: dx * (70 + Math.random() * 70), vy: dy * (70 + Math.random() * 70), life: 0.42, max: 0.42, r: 1.3 + Math.random(), c: Math.random() < 0.5 ? '#ffffff' : '#fff3b0', g: 0 }); } }
    const sp = step > Math.max(60, dt * 3000) || dt <= 0 ? 0 : step / dt; q.v += (sp - q.v) * 0.5; if (step > 0.2 && step < 60) q.a = Math.atan2(y - q.y, x - q.x); this.spin(q, x - q.x, y - q.y, dt, vis); q.x = x; q.y = y; // la traînée s'éteint en approchant du trou, pour ne jamais le cacher
    if (vis) feed(q.path, x, y, sp ? q.v : 0, clk.now() / 1000, this.c.target ? 1 : Math.min(1, Math.max(0, Math.min(...compile(this.c).holes.map(([X, Y]) => Math.hypot(x - X, y - Y))) - 14) / 34)); else q.path.on = false; q.seen = vis; return { x, y, vis };
  }
  /**
   * Roulement. La surface de la balle rejoint la vitesse de déplacement : tout de suite sur la pelouse et dans le sable, lentement sur la glace,
   * où la balle patine. Après un rebond, elle tourne donc encore un instant dans l'ancien sens, comme une vraie balle lourde.
   */
  private spin(q: Ghost, dx: number, dy: number, dt: number, vis: boolean) {
    const l = Math.hypot(dx, dy), s = surfaceAt(this.c, q.x + dx, q.y + dy); if (l > Math.max(60, dt * 3000) || dt <= 0 || !vis) { q.sx = q.sy = 0; q.mark = null; q.poses = [q.rot]; return; }
    const vx = dx / dt, vy = dy / dt, v = l / dt, k = 1 - Math.exp(-dt * (v < 4 ? 20 : s === 'ice' ? 1.8 : s === 'grass' ? 17 : 32)); q.sx += (vx - q.sx) * k; q.sy += (vy - q.sy) * k;
    const w = Math.hypot(q.sx, q.sy); q.poses = [q.rot];
    if (w > 1.5) {
      // Angle réel : distance parcourue / rayon. Très vite, le motif ferait plus d'un demi-tour par image et semblerait figé, voire tourner à l'envers :
      // la rotation affichée se tasse alors vers 34 rad/s, là où l'œil suit encore le motif. Deux poses rapprochées donnent un léger filé, jamais une bouillie.
      const r = w / BALL_R, a = Math.min(0.75, (r < 16 ? r : 16 + 18 * (1 - Math.exp((16 - r) / 40))) * dt), n = a > 0.3 ? 2 : 1, ux = q.sx / w, uy = q.sy / w; let m = q.rot; q.poses = []; for (let i = 0; i < n; i++) q.poses.push((m = rolled(m, ux, uy, i ? a * 0.22 : n > 1 ? a * 0.78 : a))); q.rot = m;
    }
    if (v < 12 || this.still) { q.mark = null; return; } const x = q.x + dx, y = q.y + dy;
    if (!q.mark) q.mark = [x, y]; else if (Math.hypot(x - q.mark[0], y - q.mark[1]) > 4) { if (s !== 'water') this.marks.push({ x: q.mark[0], y: q.mark[1], X: x, Y: y, s, t: clk.now() }); q.mark = [x, y]; if (this.marks.length > 500) this.marks.splice(0, 100); }
    if (v > 70 && Math.random() < dt * Math.min(60, v / 8)) { if (s === 'sand' || s === 'snow' || s === 'mud' || s === 'tape') this.scene.burst(x - (dx / l) * 5, y - (dy / l) * 5, 2, s === 'sand' ? ['#f3dd98', '#d9b96a'] : s === 'snow' ? '#fff' : s === 'tape' ? ['#ffb347', '#fff0c8'] : '#7b5b39', 45, 1.7, 0.4); else if (s === 'ice' && Math.random() < 0.4) this.scene.burst(x, y, 1, '#fff', 40, 1.2, 0.35); }
  }
  /** Le damier respire doucement tant que ma balle n'est pas posée, puis l'effet s'efface. */
  private glow(g: CanvasRenderingContext2D, time: number, dt: number) {
    const on = this.waiting, more = Math.max(0, 1 - (clk.now() - this.call) / 500); this.lit += ((on ? 1 : 0) - this.lit) * Math.min(1, dt * (on ? 6 : 14));
    if (this.lit > 0.02) teeGlow(g, this.c, this.lit * Math.min(1.7, 0.55 - 0.45 * Math.cos(time * 4.4) + more));
  }
  /** Traces au sol : l'herbe se relève vite, la glace garde une rayure, le sable un vrai sillon. */
  private ground(g: CanvasRenderingContext2D) {
    if (!this.marks.length) return; const now = clk.now(), life: Record<string, number> = { grass: 900, ice: 2600, sand: 9000, snow: 9000, mud: 6000, tape: 1400 }; this.marks = this.marks.filter((m) => now - m.t < (life[m.s] ?? 900)); g.lineCap = 'butt';
    for (const m of this.marks) {
      const u = 1 - (now - m.t) / (life[m.s] ?? 900), line = (w: number, c: string, a: number, o = 0) => { g.globalAlpha = a * Math.min(1, u * 2); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(m.x + o, m.y + o); g.lineTo(m.X + o, m.Y + o); g.stroke(); };
      if (m.s === 'grass') line(6.5, '#fff', 0.1 * u); else if (m.s === 'ice') line(1.6, '#fff', 0.7); else { line(8.5, m.s === 'snow' ? '#9db7cc' : m.s === 'mud' ? '#3c2a18' : m.s === 'tape' ? '#b85e0a' : '#a9803a', 0.2); line(4.5, m.s === 'snow' ? '#86a5be' : m.s === 'mud' ? '#2c1e10' : m.s === 'tape' ? '#a35208' : '#8f6a2c', 0.2, -0.5); }
    }
    g.globalAlpha = 1;
  }
  /** La balle s'écrase dans le sens du choc : direction du changement de vitesse. */
  private squash(k: number, tick: number, p: number) {
    const q = this.gh[k], t = q?.tr, c = this.play; if (!t || !c) return; const i = Math.max(1, Math.min(t.path.length / 2 - 2, tick - c.seg.shot.tick + 1)), P = t.path, d = (j: number) => P[i * 2 + j + 2] - 2 * P[i * 2 + j] + P[i * 2 + j - 2]; q.hit = { t: clk.now(), a: Math.atan2(d(1), d(0)), p };
  }
  /** Une balle tombe dans le trou : sa finition et son son, chez tout le monde, une fois. `late` : secondes déjà écoulées pour qui arrive en cours de route. */
  private hole(e: { t: number; x: number; y: number; b?: number }, i: number, late = 0) {
    if (e.b !== undefined) i = e.b; const m = this.m!, key = [m.id, m.round, m.t0, i].join(), id = m.slots[i].ball; if (this.feted.has(key)) return; this.feted.add(key); if (late >= lasts(ballOf(id))) return;
    // Poussée par un autre : elle est rentrée quand même, avec les seuls tirs de son propriétaire.
    if (this.play && !this.still && this.play.s !== i && !this.c.target && late < 0.2) { const n = m.balls[i].shots; this.flash(`${i === this.me ? 'Ta balle' : m.slots[i].name} : ${n} ${n > 1 ? 'coups' : 'coup'} !`); }
    const [x, y] = compile(this.c).holes.reduce((a, h) => (Math.hypot(h[0] - e.x, h[1] - e.y) < Math.hypot(a[0] - e.x, a[1] - e.y) ? h : a)); this.fins.push({ id, x, y, s: (m.t0 % 9973) + i * 17, t: clk.now() - late * 1000 }); if (late < 0.2) finishSound(BALL.has(id) ? id : 'atlas', i === this.me ? 1 : 0.6); if (i === this.me) buzz(30);
  }
  /** Le tir affiché va être remplacé avant sa fin (réseau en retard) : une balle rentrée garde sa finition. */
  private flush(p: Play) { if (!p.bad) for (const e of p.r.events.slice(p.ev)) if (e.k === 'hole') this.hole(e, p.s); }
  /** Plus rien à voir sur ce terrain : balles arrêtées et finitions terminées. */
  get quiet() { return !this.m || document.hidden || (this.still && this.fins.every((f) => clk.now() - f.t >= lasts(ballOf(f.id)) * 1000)); }
  private event(e: { k: string; t: number; x: number; y: number; v: number; b?: number }, i: number) {
    const far = i === this.me ? 1 : 0.6; if (e.b !== undefined) i = e.b; const p = Math.min(1, (e.v / 1500) ** 0.7); if (SHOCK.includes(e.k)) { if (!this.still || !this.world) this.squash(i, e.t, p); const a = this.gh[i].hit?.a ?? 0; if (e.k !== 'hit') this.push(-Math.cos(a), -Math.sin(a), p); } const s = this.scene, vol = this.c.theme === 'volcan' || biomeOf(this.c) === 'volcanique'; sfx(e.k, p, far);
    if (p > 0.12 && SHOCK.includes(e.k)) { const id = this.m!.slots[i].ball; if (p > 0.3 && !CALM.matches) { this.hops.push({ id, x: e.x, y: e.y, t: clk.now(), p, s: Math.round(e.t) }); if (this.hops.length > 6) this.hops.shift(); } else { this.rings.push({ x: e.x, y: e.y, t: clk.now(), p }); if (this.rings.length > 12) this.rings.shift(); } s.burst(e.x, e.y, Math.round(2 + p * 4), sparks(ballOf(id)), 70 + 110 * p, 1.9, 0.4); }
    if (e.k === 'wall' || e.k === 'stone' || e.k === 'mover') s.burst(e.x, e.y, Math.round(3 + p * 6), '#fff6dc', 60 + 90 * p, 1.8, 0.35); else if (e.k === 'rubber') { s.ping(e.x, e.y); s.burst(e.x, e.y, 10, ['#e23f45', '#fff'], 120, 2.4, 0.4); } else if (e.k === 'spring') { s.ping(e.x, e.y); s.burst(e.x, e.y, 12, ['#ffd257', '#ff3f8e', '#ffffff'], 170, 2.6, 0.45); } else if (e.k === 'leap') s.burst(e.x, e.y, 14, ['#9fd0ff', '#ffffff'], 130, 2.4, 0.4); else if (e.k === 'sand') s.burst(e.x, e.y, 12, '#f3dd98', 70, 2.2, 0.5); else if (e.k === 'tape') s.burst(e.x, e.y, 9, ['#ffb347', '#fff0c8'], 55, 2, 0.4); else if (e.k === 'snow') s.burst(e.x, e.y, 14, ['#fff', '#cfe3f0'], 80, 2.6, 0.55); else if (e.k === 'candy') s.burst(e.x, e.y, 9, ['#e6464c', '#fff'], 100, 2.1, 0.4); else if (e.k === 'mud') s.burst(e.x, e.y, 9, '#7b5b39', 60, 2.4, 0.5);
    else if (e.k === 'hit') { s.burst(e.x, e.y, Math.round(8 + p * 12), ['#ffe27a', '#ffffff', '#ff8f24'], 90 + 140 * p, 2.6, 0.4); if (i === this.me || this.play?.r.others.some((o) => o.hit && o.k === this.me)) buzz(Math.round(10 + 20 * p)); }
    else if (e.k === 'float') s.burst(e.x, e.y, 14, ['#bfefff', '#ffffff', '#5cc8ee'], 80, 2.4, 0.6, 40); else if (e.k === 'wave') { this.waves.push({ x: e.x, y: e.y, t: clk.now() }); buzz(24); }
    else if (e.k === 'repel') { const p = this.play!, f = p.r.others.find((o) => o.k === i), at = [e.x, e.y]; void f; let best: { k: number; hits: Ripple[] } | null = null, d = 1e9; for (const z of this.shields) { const g = this.gh[z.k], q = Math.hypot(g.x - at[0], g.y - at[1]); if (q < d && z.k !== i) { d = q; best = z; } } if (best) { const g = this.gh[best.k]; best.hits.push({ x: at[0], y: at[1], a: Math.atan2(at[1] - g.y, at[0] - g.x), t: 0 }); if (best.hits.length > 5) best.hits.shift(); } }
    else if (e.k === 'tide') { this.waves.push({ x: e.x, y: e.y, t: clk.now(), R: TUNE.tide.r }); this.push(0, 1, 0.7); buzz(30); }
    else if (e.k === 'frein') s.burst(e.x, e.y, 12, ['#ffffff', '#c9b79a'], 70, 2.2, 0.45); else if (e.k === 'saut') s.burst(e.x, e.y, 10, ['#d8f5b0', '#ffffff'], 90, 2, 0.35); else if (e.k === 'rafale') s.burst(e.x, e.y, 16, ['#e3f6ff', '#9fd8ff'], 150, 2, 0.45); else if (e.k === 'boomerang' || e.k === 'surcharge') { s.burst(e.x, e.y, 18, [POWERS[e.k].color, '#ffffff'], 150, 2.4, 0.45); this.rings.push({ x: e.x, y: e.y, t: clk.now(), p: 0.8 }); }
    else if (e.k === 'piege') s.burst(e.x, e.y, 18, ['#c9ef4a', '#8fbf1f', '#f2ffbf'], 80, 3, 0.6); else if (e.k === 'miroir') { s.burst(e.x, e.y, 20, ['#ffffff', '#cfe9ff', '#7fa8c8'], 160, 2.6, 0.55); this.rings.push({ x: e.x, y: e.y, t: clk.now(), p: 1 }); } else if (e.k === 'contre') { s.burst(e.x, e.y, 24, ['#ffe08a', '#ffffff', '#8b5cf0'], 150, 2.6, 0.7); this.announce(i, ['contresort']); } else if (e.k === 'garde') { s.burst(e.x, e.y, 20, ['#ffffff', '#c9b6ff', '#7a36c9'], 150, 2.6, 0.6); this.rings.push({ x: e.x, y: e.y, t: clk.now(), p: 1.1 }); this.announce(i, ['bouclier']); if (i === this.me) this.flash('Protégé !'); } else if (e.k === 'attire') s.burst(e.x, e.y, 6, ['#c48bff', '#f1e2ff'], 40, 1.8, 0.5);
    else if (e.k === 'swap') { s.burst(e.x, e.y, 20, ['#ff7ad9', '#ffffff', '#c23a9a'], 140, 2.5, 0.6); this.rings.push({ x: e.x, y: e.y, t: clk.now(), p: 1 }); this.gh[i].pop = clk.now(); this.gh[i].path = newPath(); if (i === this.me) buzz(40); }
    else if (e.k === 'splash') { if (this.c.theme === 'iles' && biomeOf(this.c) !== 'lagon') s.burst(e.x, e.y, 22, '#fff', 110, 3, 0.7, 60); else s.splash(e.x, e.y, vol); } else if (e.k === 'portal') { s.burst(e.x, e.y, 14, ['#7a4fd0', '#c9b3ff', '#ffffff'], 110, 2.4, 0.4); this.rings.push({ x: e.x, y: e.y, t: clk.now(), p: 0.55 }); if (e.v) this.gh[i].pop = clk.now() - 90; } else if (e.k === 'land') s.burst(e.x, e.y, 8, '#d8f5b0', 70, 2); else if (e.k === 'anchor') s.burst(e.x, e.y, 14, '#2f6f8f', 80, 2.4);
    else if (e.k === 'hole') this.hole(e, i);
    if (i === this.me && p > 0.4 && e.k !== 'hit' && SHOCK.includes(e.k)) buzz(Math.round(3 + 9 * p));
  }
  private drawOne(g: CanvasRenderingContext2D, o: { q: Ghost; i: number; x: number; y: number }, time: number) {
    const m = this.m!, s = m.slots[o.i], c = TEAM[s.team], air = o.q.air ?? 0, R = (o.q.r = (o.q.r ?? BALL_R) + (this.size(o.i) - (o.q.r ?? BALL_R)) * 0.22), r = R * (1 - o.q.sunk * 0.6) * (1 + 0.75 * air), mine = o.i === this.me;
    const B = ballOf(s.ball), fx = (1 - o.q.sunk) * (this.aim ? 0.55 : 0.85);
    // Entraînée par une zone à flèches : trois chevrons filent autour d'elle dans le sens du mouvement.
    if (o.q.flow > 0.05) { const [dx, dy] = o.q.dir; g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.lineCap = g.lineJoin = 'round'; for (let k = 0; k < 3; k++) { const u = (time * 1.9 + k / 3) % 1, d = -13 + u * 30, w = 5.5 + 3 * Math.sin(u * Math.PI); g.globalAlpha = Math.sin(u * Math.PI) * 0.75 * o.q.flow; g.beginPath(); g.moveTo(o.x + dx * (d - 4) - dy * w, o.y + dy * (d - 4) + dx * w); g.lineTo(o.x + dx * d, o.y + dy * d); g.lineTo(o.x + dx * (d - 4) + dy * w, o.y + dy * (d - 4) - dx * w); g.stroke(); } g.globalAlpha = 1; }
    if (fx > 0 && B.rar > 1) { g.save(); g.translate(o.x, o.y); effect(g, B, r + 1.5, time, fx, true); g.restore(); }
    g.fillStyle = 'rgba(25,25,45,.3)'; g.beginPath(); g.ellipse(o.x + 2, o.y + 4, R * 0.95 * (1 - o.q.sunk * 0.6), R * 0.7, 0, 0, 7); g.fill(); if (air) o = { ...o, y: o.y - 34 * air };
    g.lineWidth = 2.4; g.strokeStyle = c; g.beginPath(); g.arc(o.x, o.y, r + 2.4, 0, 7); g.stroke();
    const h = o.q.hit, e = h ? clk.now() - h.t : 0, z = h && e < 260 ? h.p * 0.3 * Math.exp(-e / 70) * Math.cos(e / 38) : 0, px = this.v.s * this.dpr; if (h && e >= 260) o.q.hit = null; g.save(); g.translate(o.x, o.y); if (z) { g.rotate(h!.a); g.scale(1 - z, 1 + z * 0.6); g.rotate(-h!.a); } const st = Math.min(0.14, Math.max(0, o.q.v - 420) / 6500); if (st) { g.rotate(o.q.a); g.scale(1 + st, 1 - st * 0.7); g.rotate(-o.q.a); } if (o.q.pop) { const u = (clk.now() - o.q.pop) / 340; if (u >= 1) o.q.pop = undefined; else { const k = u < 0.6 ? 0.2 + u * 1.65 : 1.19 - (u - 0.6) * 0.475; g.scale(k, k); } } drawRoll(g, B, 0, 0, r, o.q.poses, px, false, (this.discs[o.i] ??= {})); g.restore(); g.globalAlpha = 1; if (fx > 0 && B.rar > 1) { g.save(); g.translate(o.x, o.y); effect(g, B, r + 1.5, time, fx, false); g.restore(); }
    const calm = fx * Math.max(0, 1 - o.q.v / 200) * (this.aim ? 0.7 : 1); if (calm > 0.03) { g.save(); g.translate(o.x, o.y); idle(g, B, r + 2.6, time + o.i * 0.7, calm); g.restore(); }
    if (this.oily(o.i)) { for (let k = 0; k < 5; k++) { const u = (time * 0.8 + k * 0.2) % 1, a = k * 1.257 + time * 1.3, q = r + 2.5 + u * 5, x = o.x + Math.cos(a) * q, y = o.y + Math.sin(a) * q + u * u * 5, s = 1.9 * (1 - u * 0.5); g.globalAlpha = Math.sin(u * Math.PI) * 0.9; g.fillStyle = '#e8a71c'; g.beginPath(); g.moveTo(x, y - s * 1.9); g.quadraticCurveTo(x + s * 1.3, y, x, y + s); g.quadraticCurveTo(x - s * 1.3, y, x, y - s * 1.9); g.fill(); g.fillStyle = '#fff6cf'; g.beginPath(); g.arc(x - s * 0.25, y - s * 0.1, s * 0.3, 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (m.turn ? m.turn.i === o.i && this.still && m.phase === 'play' && this.tick() >= m.turn.at && !m.balls[o.i].place && !this.aim && !this.sent : mine && !m.balls[o.i].place && this.canShoot() && !this.aim) { const u = (time * 0.9) % 1; g.strokeStyle = mine ? '#fff' : c; g.globalAlpha = 1 - u; g.lineWidth = 2.5; g.beginPath(); g.arc(o.x, o.y, 11 + u * 13, 0, 7); g.stroke(); g.globalAlpha = 1; }
    // Tie-break : chaque balle porte le nom de son joueur et sa distance, du côté opposé à la cible pour ne pas passer pour la balle du centre.
    const b = m.balls[o.i]; if (this.gauged(o.i)) {
      const [tx, ty] = this.c.target!, d = Math.hypot(o.x - tx, o.y - ty), wet = b.wet !== undefined, t = `${mine ? 'Toi' : s.name} : ${cm(wet ? IN_WATER : d)}`; if (!wet) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(tx, ty); g.stroke(); g.setLineDash([]); }
      g.font = 'italic 900 14px Kanit, sans-serif'; const w = g.measureText(t).width / 2 + 6, x = Math.max(this.see[0] + 8 + w, Math.min(this.see[2] - 8 - w, o.x)), dir = o.y < ty ? -1 : 1; let y = o.y + dir * 22; while (this.tags.some((q) => Math.abs(q.x - x) < q.w + w && Math.abs(q.y - y) < 21)) y += dir * 21; this.tags.push({ x, y, w });
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - w - 1.5, y - 11.5, w * 2 + 3, 23, 9); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(x - w, y - 10, w * 2, 20, 7.5); g.fill(); g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(t, x, y + 5);
    }
  }
  /**
   * Pseudo de chaque joueur à côté de sa balle. Au-dessus par défaut ; si la place est prise par une autre balle ou un autre pseudo, il glisse sur un autre
   * côté, et y reste tant que ça vaut la peine pour ne pas sautiller. Pendant ma visée, le mien laisse la place au pourcentage et les autres s'estompent.
   */
  private names(g: CanvasRenderingContext2D, items: { q: Ghost; i: number; x: number; y: number; vis: boolean }[], dt: number) {
    const m = this.m!, [x0, y0, X0, Y0] = this.see, z = this.u, H2 = 5.5 * z, done: number[][] = [], out = items.filter((o) => o.vis && o.q.sunk < 0.4).sort((a, b) => a.i - b.i); g.font = 800 + ` ${9.5 * z}px ` + 'Nunito Variable, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
    const hit = (a: number[], b: number[]) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), R = BALL_R + 3.5;
    for (const o of out) {
      if (this.gauged(o.i)) { delete o.q.lab; continue; } // le tie-break affiche déjà nom et distance
      const s = m.slots[o.i], w = g.measureText(s.name).width / 2 + 2, side = R + w, L: [number, number][] = [[0, -16 * z], [0, 17 * z], [side, 0], [-side, 0], [w * 0.8, -15 * z], [-w * 0.8, -15 * z], [w * 0.8, 16 * z], [-w * 0.8, 16 * z], [0, -28 * z], [0, 29 * z], [side, -12 * z], [-side, -12 * z], [side, 12 * z], [-side, 12 * z], [0, -40 * z], [0, 41 * z]];
      let best = 0, low = Infinity; L.forEach(([dx, dy], k) => {
        const e = [o.x + dx - w, o.y + dy - H2, o.x + dx + w, o.y + dy + H2]; let v = k * 1.5 - (o.q.lab?.k === k ? 9 : 0); if (e[0] < x0 + 2 || e[2] > X0 - 2 || e[1] < y0 + 2 || e[3] > Y0 - 2) v += 400;
        for (const d of done) v += hit(e, d) * 4; for (const z of out) if (z !== o) v += hit(e, [z.x - R, z.y - R, z.x + R, z.y + R]) * 3; if (v < low) { low = v; best = k; }
      });
      const [dx, dy] = L[best], l = o.q.lab, k = 1 - Math.exp(-dt * 16); o.q.lab = l ? { k: best, x: l.x + (dx - l.x) * k, y: l.y + (dy - l.y) * k } : { k: best, x: dx, y: dy }; done.push([o.x + dx - w, o.y + dy - H2, o.x + dx + w, o.y + dy + H2]);
      if (o.i === this.me && this.aim) continue; const X = o.x + o.q.lab.x, Y = o.y + o.q.lab.y + 3.3 * z; g.globalAlpha = (1 - o.q.sunk) * (this.aim ? 0.55 : 0.95); g.lineWidth = 3 * z; g.strokeStyle = 'rgba(255,255,255,.88)'; g.strokeText(s.name, X, Y); g.fillStyle = TEAM[s.team]; g.fillText(s.name, X, Y);
    }
    g.globalAlpha = 1;
  }
  /** Ce que ses effets en cours ajoutent à son tir : Colosse, Bouclier, Assassin actif. */
  private own(i: number): number { const f = this.m!.balls[i].fx; return f ? (f.col ? MODS.big : 0) | (f.gar ? MODS.shield : 0) | (f.kil ? MODS.kill : 0) : 0; }
  /** Atouts actifs sur une balle : pendant son tir, et pendant la visée quand la carte est armée. */
  private mods(i: number): number { const p = this.play; if (p && !this.still) return p.s === i ? p.seg.shot.mods : 0; if (this.m!.turn && this.m!.turn.i !== i) return 0; return this.own(i) | (i === this.me ? [...this.armed].reduce((a, k) => a | modOf(this.m!.slots[i].powers[k], this.side), 0) : this.far?.s === i ? this.far.mods : this.bot?.s === i ? this.bot.shot.mods : 0); }
  private oily(i: number) { return !!(this.mods(i) & MODS.oil); }
  /** Le champ de Répulsion de cette balle est-il levé, à l'instant affiché ? */
  private fielded(i: number): boolean { const p = this.play, m = this.m!; if (m.balls[i].fin !== null && this.still) return false; if (!p || this.still) return !!m.balls[i].rep; return p.s === i ? !!(p.seg.shot.mods & MODS.repel) && !p.r.holed && !p.r.water && p.view >= p.r.at : !!((p.seg.o?.find((o) => o[0] === i)?.[3] ?? 0) & 1); }
  /** Cette balle est-elle ancrée, à l'instant affiché ? */
  private moored(i: number): boolean { const p = this.play, b = this.m!.balls[i]; if (b.fin !== null && this.still) return false; if (!p || this.still) return !!b.anc; return p.s === i ? p.seg.shot.anchor !== undefined && !p.r.holed && !p.r.water && p.view >= p.r.at : !!((p.seg.o?.find((o) => o[0] === i)?.[3] ?? 0) & 4); }
  /** Sous les balles : champs, ondes sur l'eau, ombre d'Assassin. */
  private powers(g: CanvasRenderingContext2D, items: { q: Ghost; i: number; x: number; y: number; vis: boolean }[], time: number, dt: number) {
    for (const o of items) {
      const on = o.vis && this.fielded(o.i); let z = this.shields.find((s) => s.k === o.i); if (on && !z) this.shields.push((z = { k: o.i, hits: [] })); if (!z) continue; const f = (z as { a?: number }).a ?? 0, a = f + ((on ? 1 : 0) - f) * Math.min(1, dt * 7); (z as { a?: number }).a = a; if (!on && a < 0.03) { this.shields = this.shields.filter((s) => s !== z); continue; }
      for (const h of z.hits) h.t += dt; z.hits = z.hits.filter((h) => h.t < 0.8); drawField(g, o.x, o.y, time, a * (this.aim ? 0.7 : 1), z.hits);
    }
    this.waves = this.waves.filter((w) => { const u = (clk.now() - w.t) / 620; if (u >= 1) return false; drawWave(g, w.x, w.y, u, w.R ?? WAVE_R); return true; });
    for (const o of items) if (o.vis) { if (this.wet(o)) drawRipples(g, o.x, o.y, time, 1); if (this.mods(o.i) & MODS.kill && !this.struck(o.i)) drawShade(g, o.x, o.y, BALL_R, time, 1); }
  }
  /** Zones posées par des cartes, telles que le tir affiché les trouve : un piège disparaît quand une balle s'y prend. */ private zones = new Map<number, { z: Area; a: number; on: boolean }>();
  private areas(g: CanvasRenderingContext2D, time: number, dt: number) {
    const p = this.play, l = p && !this.still ? (p.seg.z ?? []).filter((z) => !p.r.events.some((e) => e.k === 'piege' && e.t <= p.view && Math.hypot(e.x - z.x, e.y - z.y) < z.r + 2 && z.k === 'piege')) : this.m!.areas ?? []; for (const q of this.zones.values()) q.on = false;
    for (const z of l) { const q = this.zones.get(z.id); if (q) { q.z = z; q.on = true; } else this.zones.set(z.id, { z, a: 0, on: true }); } for (const [k, q] of this.zones) { q.a = Math.max(0, Math.min(1, q.a + (q.on ? dt * 3.5 : -dt * 4))); if (!q.a && !q.on) this.zones.delete(k); else drawArea(g, q.z, time, q.a); }
  }
  /** Endroit en cours de choix, avec la vraie taille de l'effet. */
  private target(g: CanvasRenderingContext2D, time: number) { const s = this.spot!, b = this.m!.balls[this.me]; if (!this.mine()) { this.shut(); return; } if (s.id === 'portail') drawReach(g, b.x, b.y, PORTAL.far); if (s.x !== undefined) drawSpot(g, s.x, s.y!, s.id === 'portail' ? radius(b) + 2 : spotR(s.id), !s.err, time); }
  /** Effets actifs d'une balle à l'instant affiché, et ce qu'il en reste. */
  private active(i: number): { id: PowerId; left: string; prep?: boolean }[] {
    const m = this.m!, p = this.play, b = m.balls[i], run = p && !this.still, o = !run ? flags(b) : p.s === i ? p.seg.f ?? (p.seg.shot.mods & MODS.big ? 8 : 0) : p.seg.o?.find((z) => z[0] === i)?.[3] ?? 0, gone = (k: string) => !!run && p.r.events.some((e) => e.k === k && e.b === i && e.t <= p.view), out: { id: PowerId; left: string; prep?: boolean }[] = [], mine = i === this.me, next = mine ? 'Jusqu’au début de ton prochain tour.' : 'Jusqu’au début de son prochain tour.', w = run && p.s === i && p.view >= p.r.at ? 0 : this.mods(i);
    if (b.fin !== null && !run) return out; const add = (id: PowerId, left: string, v: unknown, prep = false) => { if (v) out.push({ id, left, ...(prep ? { prep } : {}) }); };
    add('assassin', mine ? 'En préparation : actif à ton prochain tour.' : 'En préparation : actif à son prochain tour.', o & 128, true); add('assassin', 'Actif pour ce tir.', w & MODS.kill && !this.struck(i));
    add('invincible', 'Jusqu’à la fin de la manche.', b.inv); add('bouclier', next, o & 64); add('ancrage', mine ? 'Jusqu’à ton prochain tir.' : 'Jusqu’à son prochain tir.', this.moored(i)); add('repulsion', next, this.fielded(i)); add('colosse', next, o & 8); add('miroir', next, o & 16 && !gone('miroir')); add('contresort', 'Jusqu’au prochain pouvoir adverse.', o & 32 && !gone('contre')); add('confusion', mine ? 'Pour ton prochain tir.' : 'Pour son prochain tir.', b.daze);
    if (w) for (const id of m.slots[i].powers) if (POWERS[id].when === 'next' && w & POWERS[id].mod && !out.some((e) => e.id === id)) add(id, 'Pour ce tir.', true); return out;
  }
  /** Où en est cette carte, chez n'importe quel joueur. */
  private etat(i: number, k: number): Etat {
    const m = this.m!, id = m.slots[i].powers[k], left = m.balls[i].uses[k] > 0; if (id === 'confusion') return left ? 'libre' : m.balls.some((o, j) => o.daze && o.fin === null && m.slots[j].team !== m.slots[i].team) ? 'active' : 'finie';
    const e = this.active(i).find((z) => z.id === id); if (e) return e.prep ? 'prepa' : 'active'; if (!left && (m.areas?.some((z) => z.k === (id as string) && z.s === i))) return 'active'; return left ? 'libre' : 'finie';
  }
  /** Les états changent aussi sans message du serveur : fin d'un tir, carte engagée par un autre. */
  private stKey = ''; private states() { const m = this.m!; if (m.tb) return; const key = m.slots.map((s, i) => s.powers.map((_, k) => this.etat(i, k)[0]).join('')).join(); if (key !== this.stKey) { this.stKey = key; this.drawHud(); } }
  /** Petites pastilles des effets actifs, à côté de chaque balle. Les toucher explique l'effet. */
  private effects(g: CanvasRenderingContext2D, items: { q: Ghost; i: number; x: number; y: number; vis: boolean }[]) {
    this.badges = []; const r = 7.6 * this.u; for (const o of items) { if (!o.vis || o.q.sunk || this.gauged(o.i)) continue; const l = this.active(o.i).slice(0, 4); if (!l.length) continue; const R = (o.q.r ?? BALL_R) + r + 7, flip = o.x + R + l.length * r * 1.85 > this.see[2] - 4 ? -1 : 1; g.globalAlpha = this.aim ? 0.55 : 1; l.forEach((e, k) => { const x = o.x + flip * (R + k * r * 1.85), y = o.y; drawBadge(g, e.id, x, y, r); this.badges.push({ x, y, r, s: o.i, ...e }); }); g.globalAlpha = 1; }
  }
  /** Rayon à afficher, à l'instant montré. */
  private size(i: number): number { const p = this.play, run = p && !this.still, big = run ? (p.s === i ? p.seg.shot.mods & MODS.big : (p.seg.o?.find((z) => z[0] === i)?.[3] ?? 0) & 8) : this.m!.balls[i].fx?.col; if (big) return TUNE.big.r; return this.mods(i) & MODS.mini && !(run && p.view >= p.r.at) ? TUNE.mini.r : BALL_R; }
  private wet(o: { i: number; x: number; y: number }) { return !this.gh[o.i].air && surfaceAt(this.c, o.x, o.y) === 'water'; }
  /** Son Assassin a déjà servi pendant ce tir. */
  private struck(i: number) { const p = this.play; return !!p && !this.still && p.s === i && p.r.events.some((e) => e.k === 'kill' && e.t <= p.view); }
  /** Par-dessus les balles : bulle, voile, pointes, spectres. */
  private above(g: CanvasRenderingContext2D, items: { q: Ghost; i: number; x: number; y: number; vis: boolean }[], time: number) {
    for (const o of items) if (o.vis) { const b = this.mods(o.i), w = this.wet(o), fx = this.active(o.i), is = (id: PowerId) => fx.some((e) => e.id === id), rr = o.q.r ?? BALL_R; for (const e of fx) if (!(e.id === 'repulsion' && this.fielded(o.i))) drawAura(g, e.id, o.x, o.y, rr, time, e.prep); if (is('colosse')) drawGiant(g, o.x, o.y, rr); if (is('miroir')) drawMirror(g, o.x, o.y, rr, time); if (is('contresort')) drawWard(g, o.x, o.y, rr, time); if (w || b & MODS.float) drawBubble(g, o.x, o.y, BALL_R, time, w ? 1 : 0.7); if (b & MODS.ghost) drawVeil(g, o.x, o.y, BALL_R, time, 1); if (b & MODS.heavy) drawRam(g, o.x, o.y, BALL_R, time, 1); const z = this.m!.balls[o.i]; if (this.moored(o.i)) drawMoor(g, o.x, o.y, BALL_R, time, 1); if (z.inv && z.fin === null) drawAegis(g, o.x, o.y, BALL_R, time, 1); if (z.daze && z.fin === null) drawDizzy(g, o.x, o.y, BALL_R, time, 1); }
    this.wraiths = this.wraiths.filter((w) => { const u = (clk.now() - w.t) / 1250; if (u >= 1) return false; drawWraith(g, w.x, w.y, u); return true; });
  }
  /**
   * Trait de visée : une bande crème bien visible, opaque contre la balle, qui s'efface vers son bout. Sa longueur suit le pourcentage et aucun obstacle ne la coupe.
   * Jusqu'à la Précision du joueur, ses bords sont parallèles. Au-delà, elle s'ouvre en éventail et se réchauffe : ses bords sont les limites réelles du tir.
   */
  private drawAim(g: CanvasRenderingContext2D, i: number, a: Aim, s: Shot) {
    const m = this.m!, b = m.balls[i], P = aimP(m.slots[i].P, b), mine = i === this.me, n = forceOf(a.p * P.vmax), reach = beamReach(n), open = Math.tan(spread(P, a.p)), d0 = BALL_R + 0.5;
    // Effet latéral : le même trait, courbé comme le sera la course.
    const k0 = s.mods & SPIN ? (s.mods & MODS.spinL ? 1 : -1) / TUNE.spin : 0, at = (d: number, w: number): [number, number] => { if (!k0) return [b.x + a.dx * d - a.dy * w, b.y + a.dy * d + a.dx * w]; const t = k0 * d, X = Math.sin(t) / k0 + w * Math.sin(t), Y = (Math.cos(t) - 1) / k0 + w * Math.cos(t); return [b.x + a.dx * X - a.dy * Y, b.y + a.dy * X + a.dx * Y]; }, line = mine ? '#fff' : TEAM[m.slots[i].team];
    // Teinte : crème pour moi, couleur d'équipe éclaircie pour les autres ; elle chauffe avec l'écart entre la force et la Précision.
    const base = mine ? [255, 249, 232] : [1, 3, 5].map((k) => (parseInt(line.slice(k, k + 2), 16) + 255) / 2), heat = Math.min(1, open / 0.075), mix = (k: number) => base.map((v, q) => Math.round(v + ([226, 142, 104][q] - v) * k)).join();
    const ramp = (o: number, dark = false) => { const q = g.createLinearGradient(...at(d0, 0), ...at(reach, 0)); for (const [u, k] of [[0, 1], [0.3, 0.9], [0.62, 0.6], [0.85, 0.24], [1, 0]]) q.addColorStop(u, `rgba(${dark ? '24,38,34' : mix(heat * Math.min(1, u * 1.5) * 0.85)},${(o * k * (1 - 0.35 * heat * u)).toFixed(3)})`); return q; };
    const band = (e: number) => { const h = (d: number) => BEAM * this.u + 0.08 * BALL_R * heat + e + d * open; g.beginPath(); const N = k0 ? 16 : 1; for (let i = 0; i <= N; i++) { const d = d0 + ((reach - d0) * i) / N; g[i ? 'lineTo' : 'moveTo'](...at(d, h(d))); } for (let i = N; i >= 0; i--) { const d = d0 + ((reach - d0) * i) / N; g.lineTo(...at(d, -h(d))); } g.closePath(); };
    g.save(); g.globalAlpha = 1; g.lineCap = g.lineJoin = 'round'; g.setLineDash([]);
    const pow = m.slots[i].powers.find((id) => POWERS[id].mod & s.mods & ~MODS.big); if (pow) { band(1); g.strokeStyle = POWERS[pow].color; g.globalAlpha = 0.85; g.lineWidth = 1.8; g.stroke(); g.globalAlpha = 1; } // une carte engagée colore le bord du trait
    band(0.4); g.strokeStyle = ramp(0.34, true); g.lineWidth = 0.9; g.stroke(); band(0); g.fillStyle = ramp(0.95); g.fill();
    // Repères : seulement s'ils peuvent servir, et recalculés seulement quand la visée change.
    const near = this.field(i).some(([, x, y]) => { const u = (x - b.x) * a.dx + (y - b.y) * a.dy; return u > 0 && u < reach + 40 && Math.abs((y - b.y) * a.dx - (x - b.x) * a.dy) < 60; });
    if (near || s.mods & 32) {
      const key = [i, s.dx, s.dy, s.mods, this.c.movers ? s.tick >> 3 : 0, b.x, b.y].join(); if (key !== this.pvKey) { this.pvKey = key; this.pvAt = s.tick; this.pv = simulate(compile(this.c), b.x, b.y, { ...s, mods: s.mods | this.own(i) }, P, { record: true, maxTicks: HZ * (s.mods & 32 ? 9 : 3), others: aside(m.slots, { x: b.x, y: b.y, shot: s, o: this.field(i) }), t: m.slots[i].team, home: b.land, areas: m.areas }); }
      const pv = this.pv!, p = pv.path, n = p.length / 2, stop = pv.events.find((e) => STOPS.includes(e.k)), k1 = Math.min(n - 1, stop ? Math.max(1, stop.t - this.pvAt) : n - 1);
      // Pouvoir Prisme : lui seul montre la suite de la course, rebonds compris.
      if (s.mods & 32) { g.beginPath(); g.moveTo(b.x, b.y); for (let k = 1, e = Math.min(n - 1, k1 + Math.round((14 + P.aim * 2.2) * 3)); k <= e; k++) { const x = p[k * 2], y = p[k * 2 + 1]; if (Math.hypot(x - p[k * 2 - 2], y - p[k * 2 - 1]) > 26) g.moveTo(x, y); else g.lineTo(x, y); } g.strokeStyle = line; g.globalAlpha = 0.6; g.lineWidth = 1.4; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]); }
      // Une balle sur la route : un court trait, du même blanc, dit vers où elle partira.
      const o = stop?.k === 'hit' || stop?.k === 'swap' ? pv.others.find((q) => q.hit) : null, q = o && this.field(i).find(([k]) => k === o.k);
      if (o && q && Math.hypot(p[k1 * 2] - b.x, p[k1 * 2 + 1] - b.y) < reach) { const z = Math.min(o.path.length / 2 - 1, k1 + 12), ex = o.path[z * 2] - q[1], ey = o.path[z * 2 + 1] - q[2], l = Math.hypot(ex, ey) || 1, L = 10 + Math.max(16, Math.min(40, l * 1.2)), U = q[1] + (ex / l) * L, V = q[2] + (ey / l) * L, f = g.createLinearGradient(q[1], q[2], U, V); f.addColorStop(0.25, 'rgba(255,255,255,.8)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = 1; g.strokeStyle = f; g.lineWidth = 1.7; g.beginPath(); g.moveTo(q[1] + (ex / l) * 10, q[2] + (ey / l) * 10); g.lineTo(U, V); g.stroke(); }
    }
    g.restore();
    if (mine) this.percent(g, b.x, b.y, a.dx, a.dy, n); // la force des autres reste leur secret
  }
  /** Force du tir, en tout petit de l'autre côté du trait : sous la balle, ou au-dessus si le tir part vers le bas ou si la place manque. */
  private percent(g: CanvasRenderingContext2D, bx: number, by: number, dx: number, dy: number, p: number) {
    const z = this.u, [x0, , X, Y] = this.see, up = dy > 0.5 || by + 24 * z > Math.min(Y, sizeOf(this.c)[1] + 6), t = Math.round(p) + '%', y = by + (up ? -17 : 17) * z; g.font = 900 + ` ${7.4 * z}px ` + 'Nunito Variable, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(t).width + 8 * z, x = Math.max(x0 + w / 2 + 3, Math.min(X - w / 2 - 3, bx)); g.fillStyle = 'rgba(12,40,30,.3)'; g.beginPath(); g.roundRect(x - w / 2, y - 5.4 * z, w, 10.8 * z, 5.4 * z); g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.fillText(t, x, y + 0.5); g.textBaseline = 'alphabetic';
  }
  /** Visée à montrer cette image : la mienne, celle d'un autre joueur ou celle d'un adversaire virtuel. */
  private aims(g: CanvasRenderingContext2D, dt: number) {
    const m = this.m!, tick = this.tick(), t = m.turn; if (this.me >= 0) this.share();
    if (this.aim?.ok) this.drawAim(g, this.me, this.aim, this.shotFor()); else if (this.aim) { if (!this.aim.far) return; const b = m.balls[this.me]; this.percent(g, b.x, b.y, 0, -1, 0); }
    else if (this.far && t?.i === this.far.s && this.still && m.phase === 'play' && clk.now() - this.far.t < 4000) {
      const f = this.far, k = Math.min(1, dt * 13); f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k; const p = Math.hypot(f.x, f.y); if (p > 0.002) { this.drawAim(g, f.s, { dx: f.x / p, dy: f.y / p, p: Math.min(1, p) }, { tick: Math.floor(tick), dx: Math.trunc(f.x * 1000), dy: Math.trunc(f.y * 1000), mods: f.mods }); }
    } else if (this.bot && t?.i === this.bot.s && !this.gh[this.bot.s].sit && this.still && m.phase === 'play') {
      const q = this.bot, h = q.shot, end = h.tick - 10, l = Math.hypot(h.dx, h.dy) || 1; if (tick < q.from) { /* il regarde le terrain */ } else if (tick < h.tick + 2 * HZ) {
        // Quatre mains différentes : l'une vise d'un trait, l'autre balaie large, une autre s'arrête, se ravise, puis corrige. La dernière essaie d'abord un autre angle et une autre force, réfléchit, puis change d'idée.
        const u = Math.min(1, (tick - q.from) / Math.max(30, end - q.from)), e = Math.trunc(Math.abs(h.dx * 7 + h.dy * 13)), kind = e % 4, step = kind === 3 ? (u < 0.45 ? 0 : 1 - (1 - (u - 0.45) / 0.55) ** 2) : kind === 2 ? (u < 0.4 ? u * 1.25 : u < 0.58 ? 0.5 : 0.5 + (u - 0.58) * 1.19) : kind ? u : Math.min(1, u * 1.35), w = (1 - step) ** 2, ang = Math.atan2(h.dy, h.dx) + q.side * ([0.3, 0.75, 0.5, 0.42][kind] * w + 0.045 * Math.sin(u * 11 + (e % 7)) * (1 - step)), p = Math.max(0.03, (l / 1000) * (kind === 3 ? Math.min(1, u * 5) * (1 - 0.3 * w) : Math.min(1, step * [2.2, 1.5, 1.9][kind])) * (1 + (0.08 + 0.02 * (e % 6)) * Math.sin(u * 8) * (1 - step))), P = Math.min(1, p), dx = Math.cos(ang), dy = Math.sin(ang); this.drawAim(g, q.s, { dx, dy, p: P }, u >= 1 ? { ...h, tick: Math.max(h.tick, Math.floor(tick)) } : { tick: Math.floor(tick), dx: Math.trunc(dx * P * 1000), dy: Math.trunc(dy * P * 1000), mods: h.mods });
      }
    }
  }
  /** Élimination : une onde, puis une tête de mort qui s'envole. */
  private skull(g: CanvasRenderingContext2D) {
    const e = this.elim!, u = (clk.now() - e.t) / 1300; if (u >= 1) { this.elim = null; return; } const k = Math.min(1, u * 5), s = 1.25 * (k < 1 ? k * (1.7 - 0.7 * k) : 1), x = e.x, y = e.y - 34 * u;
    if (u < 0.45) { g.globalAlpha = 1 - u / 0.45; g.strokeStyle = '#ff3b30'; g.lineWidth = 7 * (1 - u); g.beginPath(); g.arc(e.x, e.y, 10 + u * 130, 0, 7); g.stroke(); }
    g.globalAlpha = Math.min(1, (1 - u) * 2.4); g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#fff'; g.strokeStyle = '#1b1c2b'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath(); g.arc(0, -3, 12, 2.5, 0.64); g.lineTo(7, 12); g.lineTo(-7, 12); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#1b1c2b'; for (const d of [-4.8, 4.8]) { g.beginPath(); g.arc(d, -2, 3.4, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, 2); g.lineTo(-2, 5.5); g.lineTo(2, 5.5); g.fill(); g.lineWidth = 1.5; g.beginPath(); for (const d of [-3, 0, 3]) { g.moveTo(d, 8.5); g.lineTo(d, 12); } g.stroke(); g.restore(); g.globalAlpha = 1;
  }
  private bubble(g: CanvasRenderingContext2D, x: number, y: number, t: string, c: string) { g.font = '800 12px Nunito Variable, sans-serif'; const w = g.measureText(t).width + 18; x = Math.max(this.see[0] + w / 2 + 6, Math.min(this.see[2] - w / 2 - 6, x)); y = Math.max(this.see[1] + 22, y); g.fillStyle = 'rgba(30,25,45,.25)'; g.beginPath(); g.roundRect(x - w / 2, y - 16, w, 25, 9); g.fill(); g.fillStyle = '#fffaf0'; g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - w / 2, y - 19, w, 25, 9); g.fill(); g.stroke(); g.fillStyle = '#2b2a33'; g.textAlign = 'center'; g.fillText(t, x, y - 2); }
  // ------------------------------------------------------------ tableau de marque
  private clock(tick: number) {
    const m = this.m!, el = $('#clock') as HTMLElement | null; if (m.phase === 'between' || m.phase === 'done') return;
    if (tick < -40) { if (!m.turn && el) el.textContent = '0:00'; return; }
    if (!this.begun) { this.begun = true; this.intro(); if (tick < 90 && m.tb) { this.flash(m.sem === 'survie' ? 'Finale !' : m.sem === 'precision' ? 'Vise la cible' : 'Tie-break !'); sfx('go'); } else if (tick < 90 && m.sem === 'chaos') { this.flash('Nouvelles cartes !'); sfx('go'); } if (m.phase === 'count') m.phase = 'play'; this.drawHud(); }
    if (!m.turn && el) {
      if (m.balls[Math.max(0, this.me)].place) el.textContent = '0:00'; else { tick -= m.s0 ?? 0; const end = this.c.limit * HZ, left = (end - tick) / HZ, s = left < 15 ? Math.max(0, left) : tick / HZ, txt = left < 15 ? Math.ceil(s) + ' s' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; if (el.textContent !== txt) { el.textContent = txt; el.classList.toggle('hot', left < 15); } }
    } else if (m.turn) {
      const t = m.turn, on = t.i >= 0 && this.still && tick >= t.at, left = Math.max(0, Math.ceil((t.end - tick) / HZ)), bar = document.querySelector<HTMLElement>('#turn>i');
      if (on && this.told !== t.i + ':' + t.at) { this.told = t.i + ':' + t.at; if (t.i === this.me) { const one = this.decisive(), at = stake(m, this.me); if (tick > 90 && (one || !m.balls[this.me].place)) this.flash(one ? 'Dernière chance !' : at ? `Vise la ${at}e place !` : 'À toi !'); sfx('turn'); buzz(12); } this.drawHud(); }
      if (on && bar) { bar.style.width = Math.max(0, (100 * (t.end - tick)) / (t.end - t.at)) + '%'; bar.parentElement!.classList.toggle('hot', left <= 5); const s = bar.parentElement!.querySelector('.tm'), n = String(Math.min(99, left)); if (s && s.textContent !== n) s.textContent = n; }
      this.hurry(on && t.i === this.me && !this.sent ? (t.end - tick) / HZ : 99);
    }
    const k = m.balls.map((b, i) => (this.holed(i) ? 1 : 0)).join('') + (this.still ? 'r' : 'm') + (this.canPlace() ? 'p' : '') + (m.turn ? 0 : tick >= m.balls[Math.max(0, this.me)].rest); if (k !== this.hudKey) { this.hudKey = k; this.drawHud(); }
  }
  /** La balle est-elle visiblement dans le trou ? On n'annonce rien avant que le joueur l'ait vu. */
  /** Tie-break : les distances ne s'affichent qu'une fois la cible touchée par quelqu'un, ou après le tout dernier tir. */
  private gauged(i: number) { const m = this.m!, b = m.balls[i]; return !this.cam && !!this.c.target && !!b.prev && !b.out && this.still && (this.decisive() || (!!m.turn && m.turn.i < 0)); }
  /** Une balle est rentrée, ou au tie-break posée sur la cible : chacun joue son dernier tir. */
  private decisive() { const m = this.m!; if (podium(m) && !m.tb) return !!m.turn && stake(m, m.turn.i) === 1; return m.balls.some((b) => (m.tb ? this.still && scored(this.c, b) : b.fin !== null)); }
  private holed(i: number) { const b = this.m!.balls[i], p = this.play; return b.fin !== null && (!p || !this.gh[i].tr || p.view >= b.fin); }
  /** Tableau de marque : une ligne par joueur (par équipe en 2v2) avec tirs et manches gagnées. Le chrono du tour est dans la ligne de celui qui joue. */
  drawHud() {
    const m = this.m; if (!m) return; const t = m.turn, now = t && m.phase === 'play' && this.still ? t.i : t && !this.still ? this.play!.s : -1, me = m.slots[this.me], mb = m.balls[this.me];
    const face = (i: number) => { const s = m.slots[i]; /* une flèche désigne le portrait de qui joue */ return `<button class="face${s.left || s.away ? ' off' : ''}${i === now ? ' joue' : ''}" data-a="card:slot:${i}" aria-label="Profil de ${esc(s.name)}">${pic(s, TEAM[s.team])}${s.uid ? '' : `<i class="vb">${icon('bot')}</i>`}</button>`; };
    const hexes = (s: Slot, i: number) => (m.tb ? '' : `<span class="hx">${s.powers.map((p, k) => hex(p, { libre: '', prepa: 'pre', active: 'act', finie: 'off' }[this.etat(i, k)])).join('')}</span>`);
    const line = (l: number[], k: number, all: number[][]) => { const i = l.includes(now) ? now : l.includes(this.me) ? this.me : l[0], s = m.slots[i], on = l.includes(now), out = (!!m.tb && !m.tb.includes(s.team)) || !!m.gone?.includes(s.team), turn = on && !!t && this.still && m.phase === 'play'; return `<div class="sr${on ? ' now' : ''}${k >= all.length / 2 ? ' bas' : ''}${out ? ' out' : ''}${i === this.me ? ' me' : ''}" data-a="card:slot:${i}" role="button" aria-label="Classement et statistiques de ${esc(s.name)}"${turn ? ' id="turn"' : ''} style="--c:${TEAM[s.team]}"><i></i>${l.map(face).join('')}<b>${esc(s.name)}</b>${turn ? '<em class="tm num" aria-label="Secondes restantes"></em>' : ''}${m.mode === 'ffa' ? '' : hexes(s, i)}<small class="${this.holed(i) ? 'fin' : ''}" title="Tirs">${out ? '' : m.balls[i].shots}</small>${m.sem === 'survie' ? '' : `<strong>${m.wins[s.team]}</strong>`}</div>`; };
    const idx = m.slots.map((_, i) => i), rows = TEAMS[m.mode] ? [0, 1].map((k) => idx.filter((i) => m.slots[i].team === k)) : idx.map((i) => [i]), eyes = m.eyes ? `<span class="eyes">${icon('eye')}${m.eyes}</span>` : '';
    const last = !!t && t.i >= 0 && m.phase === 'play' && this.decisive(), cap = this.local ? 'Tutoriel' : m.film ? 'Replay' : this.me < 0 ? 'Tu observes' : last ? (t.i === this.me ? 'Dernière chance !' : 'Dernier tir') : t && t.i >= 0 && m.phase === 'play' && stake(m, t.i) ? `Pour la ${stake(m, t.i)}e place` : m.sem ? (m.sem === 'survie' && m.tb ? 'Finale' : SEM.get(m.sem)!.name) : m.tb ? 'Tie-break' : !t ? this.c.name : m.kind === 'tour' && etape(m) ? etape(m) : m.kind === 'ranked' ? (m.mode === 'ffa' ? 'Chacun pour soi' : 'Vrais joueurs') : m.kind === 'tour' ? 'Tournoi' : m.kind === 'training' ? 'Entraînement' : m.comp ? 'Classé' : 'Entre amis';
    // Trois repères, jamais plus : couleur du gagnant, gris barré pour une manche nulle, contour clair pour la manche en cours.
    const aim = m.sem === 'precision', all = aim ? m.results : m.results.filter((r) => !r.tie), done = all.slice(0, 2), live = this.still ? done.length : Math.min(done.length, m.phase === 'between' ? done.length - 1 : 2), tie = !this.still ? undefined : aim ? m.results[2] : m.tie ?? m.results.find((r) => r.tie), now3 = m.tb && !aim ? 2 : Math.max(0, live), end = m.phase === 'done' || m.winner >= 0;
    const say = [0, 1, 2].map((k) => { const r = k < 2 ? done[k < live ? k : 9] : tie; return r ? (r.win < 0 ? 'nul' : 'won') : k === now3 && !end ? 'cur' : ''; }), dots = t && m.bo > 1 ? `<span class="dots" role="img" aria-label="${m.tb && !aim ? `Manche 3 sur 3, ${m.sem ? 'finale' : 'tie-break'}` : `Manche ${Math.min(3, now3 + 1)} sur 3`}">${say.map((c, k) => { const r = k < 2 ? done[k] : tie; return `<i class="${c}"${c === 'won' ? ` style="--w:${TEAM[r!.win]}"` : ''}></i>`; }).join('')}</span>` : '';
    $('#band').innerHTML = `${dots}${eyes}<b>${esc(cap)}</b>`;
    $('#board').className = m.mode; $('#board').innerHTML = t ? rows.map(line).join('') : `<div class="sr solo" style="--c:${TEAM[0]}"><div id="clock"></div><small>${m.balls[Math.max(0, this.me)].shots}</small></div>`;
    $('#powers').innerHTML = me && !m.tb ? me.powers.map((p, k) => { const e = this.etat(this.me, k); return `<button class="pw ${e}${mb.fin === null ? '' : ' off'}" data-pw="${k}" style="--rc:${cardTint(p)}" aria-label="${POWERS[p].name}, ${ETAT[e]}">${hex(p)}${e !== 'libre' ? `<u class="et ${e}">${e === 'prepa' ? 'Prépare' : ETAT[e]}</u>` : mb.left ? `<em>${mb.left[k]}</em>` : mb.uses[k] > 1 ? `<em>${mb.uses[k]}</em>` : ''}</button>`; }).join('') : '';
    if (!t) this.clockNow();
  }
  /** Compte à rebours des cinq dernières secondes de mon tour, même pendant la visée. Il s'arrête dès que le tir part. */
  private hurry(left: number) {
    const e = $('#hurry'), show = left <= HURRY && left > 0, n = Math.ceil(left); if (e.hidden === show) e.hidden = !show; if (left > HURRY) { this.secs = 0; return; }
    if (show) $('#ring').style.strokeDashoffset = String(100 - (100 * left) / HURRY);
    if (n !== this.secs && n >= 0) { this.secs = n; const s = $('#secs'); s.textContent = String(n); s.classList.remove('beat'); void s.offsetWidth; s.classList.add('beat'); if (n <= 5 && n) sfx('count', (5 - n) / 4); }
  }
  private clockNow() { const e = $('#clock'); if (!e.textContent) e.textContent = '0:00'; }
}
