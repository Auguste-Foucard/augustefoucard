import { inPoly, inShape, serrer, type Course, type Force, type V } from './course.ts';
import { surfaceAt } from './physics.ts';
import { teeFree } from './tee.ts';
import { PRETS } from './prets.ts';

/** Flèches : la même poussée partout, sur tous les terrains, pour que chaque joueur puisse l'anticiper (200 + 5 %). Les valeurs écrites dans les terrains ne servent plus que de trace. */
export const FLECHES = 210;
/** Un bord plus proche que cela du bord d'une zone ferme le couloir : les flèches vont jusqu'à lui. */
const BORD = 34, VIRAGE = 44; // un courant qui suit un chemin est toujours un couloir
const q = (x: number) => Math.round(x * 10) / 10;
type Mur = { ax: number; ay: number; bx: number; by: number; r: number };
const loin = (x: number, y: number, s: Mur) => { const ex = s.bx - s.ax, ey = s.by - s.ay, l = ex * ex + ey * ey; let u = l ? ((x - s.ax) * ex + (y - s.ay) * ey) / l : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const dx = x - s.ax - ex * u, dy = y - s.ay - ey * u; return Math.sqrt(dx * dx + dy * dy) - s.r; };
const sol = (c: Course, x: number, y: number) => { const g = c.grounds; if (g) for (let i = g.length - 1; i >= 0; i--) if (inShape(g[i], x, y)) return g[i].s; return 'grass'; };

/**
 * Élargit chaque zone à flèches jusqu'aux bords de son couloir : plus de bande morte le long des murs, et la zone dessinée est exactement la zone qui pousse.
 * On s'arrête avant l'eau, un autre sol, une autre zone ou un départ ; au milieu d'un grand espace, rien ne change.
 */
function elargir(c: Course): Course {
  if (!c.forces) return c; const murs: Mur[] = [], ferme = (p: V[]) => p.forEach((a, i) => { const b = p[(i + 1) % p.length]; murs.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], r: 0 }); }); ferme(c.outline); c.solids?.forEach((s) => ferme(s.p)); c.bars?.forEach((b) => murs.push({ ax: b.a[0], ay: b.a[1], bx: b.b[0], by: b.b[1], r: b.r ?? 5 }));
  const tees = [c.tee, c.tee2].filter((t) => !!t), trous = [c.hole, ...(c.hole2 ? [c.hole2] : [])];
  /** Jusqu'où étendre depuis (x, y) dans la direction (dx, dy) : 0 si rien ne ferme le passage. */
  const jusque = (f: Force, x: number, y: number, dx: number, dy: number, max = BORD) => {
    const s0 = sol(c, x - dx * 2, y - dy * 2);
    for (let d = 0; d <= max; d++) {
      const X = x + dx * d, Y = y + dy * d; if (murs.some((m) => loin(X, Y, m) <= 0.5) || !inPoly(c.outline, X, Y)) return d + (d ? 1 : 0);
      if (d && (sol(c, X, Y) !== s0 || c.forces!.some((o) => o !== f && o.k !== 'wind' && inShape(o, X, Y)))) return d - 1;
      if (tees.some(([a, b, w, h]) => X > a - 9 && X < a + w + 9 && Y > b - 9 && Y < b + h + 9) || trous.some((h) => (h[0] - X) ** 2 + (h[1] - Y) ** 2 < 20 * 20)) return Math.max(0, d - 1);
    }
    return 0;
  };
  const un = (f: Force): Force => {
    if (f.k === 'wind') return f; const [dx, dy] = f.dir;
    if ('rect' in f) {
      const [x, y, w, h] = f.rect, up = Math.abs(dy) > 0.99; if (!up && Math.abs(dx) < 0.99) return f;
      const cote = (s: 1 | -1) => { let m = 99; for (let i = 0; i <= 6; i++) m = Math.min(m, up ? jusque(f, s > 0 ? x + w : x, y + 1 + ((h - 2) * i) / 6, s, 0) : jusque(f, x + 1 + ((w - 2) * i) / 6, s > 0 ? y + h : y, 0, s)); return m; }, a = cote(-1), b = cote(1);
      return a || b ? { ...f, rect: up ? [q(x - a), y, q(w + a + b), h] : [x, q(y - a), w, q(h + a + b)] } : f;
    }
    return f;
  };
  /** Courant qui suit un chemin : on tire chaque bord jusqu'au mur, section par section, en comblant les petits creux dans les virages. */
  const courant = (l: Force[]): Force[] => {
    const P = l.map((f) => (f as { poly: V[] }).poly), A = [...P.map((p) => p[0]), P[P.length - 1][1]], B = [...P.map((p) => p[3]), P[P.length - 1][2]];
    const tire = (p: V[], o: V[]): V[] => { const dir = p.map((a, i): V => { const x = a[0] - o[i][0], y = a[1] - o[i][1], n = Math.sqrt(x * x + y * y) || 1; return [x / n, y / n]; }), n = p.map((a, i) => jusque({ ...l[Math.min(i, l.length - 1)] }, a[0], a[1], dir[i][0], dir[i][1], VIRAGE)); for (let i = 1; i < n.length; i++) if (!n[i] && n[i - 1]) { let k = i; while (k < n.length && !n[k]) k++; if (k < n.length && k - i <= 4) for (let m = i; m < k; m++) n[m] = n[i - 1] + ((n[k] - n[i - 1]) * (m - i + 1)) / (k - i + 1); } for (let i = 1; i + 1 < n.length; i++) n[i] = Math.max(n[i], Math.min(n[i - 1], n[i + 1])); return p.map((a, i): V => [q(a[0] + dir[i][0] * n[i]), q(a[1] + dir[i][1] * n[i])]); };
    const a = tire(A, B), b = tire(B, A); return l.map((f, i) => ({ ...f, poly: [a[i], a[i + 1], b[i + 1], b[i]] }) as Force);
  };
  const troncon = (f: Force) => { if (f.k === 'wind' || !('poly' in f) || f.poly.length !== 4) return false; const [a, b, e, g] = f.poly, suit = (p: V, r: V) => { const l = Math.sqrt((r[0] - p[0]) ** 2 + (r[1] - p[1]) ** 2); return l > 0.01 && ((r[0] - p[0]) * f.dir[0] + (r[1] - p[1]) * f.dir[1]) / l > 0.7; }; return suit(a, b) || suit(g, e); };
  const pareil = (p: V, r: V) => p[0] === r[0] && p[1] === r[1], out: Force[] = [];
  for (let i = 0; i < c.forces.length; i++) { const f = c.forces[i]; if (!troncon(f)) { out.push(un(f)); continue; } const l = [f]; for (; i + 1 < c.forces.length; i++) { const n = c.forces[i + 1], p = (l[l.length - 1] as { poly: V[] }).poly; if (!troncon(n) || !pareil((n as { poly: V[] }).poly[0], p[1]) || !pareil((n as { poly: V[] }).poly[3], p[2])) break; l.push(n); } out.push(...courant(l)); }
  return { ...c, forces: out };
}
/** Prépare un parcours pour le jeu : format commun, puis flèches. */
type Zone = [number, number, number, number];
/** Zone de départ des parcours resserrés : assez grande pour six balles, et jouable jusqu'au dernier pixel. */
function depart(c: Course): Course {
  if (!c.tee) return c;
  const sol = surfaceAt(c, ...c.start), ok = ([x, y, w, h]: Zone) => { for (let i = Math.ceil(x); i <= x + w; i += 2) for (let j = Math.ceil(y); j <= y + h; j += 2) if (!teeFree(c, i, j) || surfaceAt(c, i, j) !== sol || (i - c.hole[0]) ** 2 + (j - c.hole[1]) ** 2 < 3600) return false; return teeFree(c, x + w, y) && teeFree(c, x, y + h) && teeFree(c, x + w, y + h); };
  if (c.tee[2] * c.tee[3] > AIRE && ok(c.tee)) return c;
  // On pousse les bords un à un (en carré, en hauteur ou en largeur) et l'on garde la meilleure zone.
  let best: Zone = [c.start[0], c.start[1], 0, 0];
  for (const forme of [1, 0.25, 4]) {
    let z: Zone = [Math.floor(c.start[0]) - 2, Math.floor(c.start[1]) - 2, 4, 4]; const clos = new Set<number>();
    for (let n = 0; n < 400 && clos.size < 4 && z[2] * z[3] <= AIRE; n++) { const [x, y, w, h] = z, k = [0, 1, 2, 3].filter((i) => !clos.has(i)).sort((a, b) => (a < 2 ? w : h * forme) - (b < 2 ? w : h * forme) || (n % 2 ? a - b : b - a))[0], t = ([[x - 2, y, w + 2, h], [x, y, w + 2, h], [x, y - 2, w, h + 2], [x, y, w, h + 2]] as Zone[])[k]; if (ok(t)) z = t; else clos.add(k); }
    if (z[2] * z[3] > best[2] * best[3] + 1) best = z; if (best[2] * best[3] > AIRE) break;
  }
  return { ...c, tee: best };
}
const AIRE = 3100;
/** Le départ s'arrête avant les flèches : on rogne le côté qui coûte le moins de place, le point de départ reste dedans. */
function degage(c: Course): Course {
  if (!c.tee || !c.forces) return c; const M = 5, L = c.forces.filter((f) => f.k !== 'wind'), libre = ([x, y, w, h]: Zone) => { for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) { const X = x - M + ((w + 2 * M) * i) / 24, Y = y - M + ((h + 2 * M) * j) / 24; if (inPoly(c.outline, X, Y) && L.some((f) => inShape(f, X, Y))) return false; } return true; };
  const [x, y, w, h] = c.tee; if (L.every((f) => { for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) if (inShape(f, x + (w * i) / 24, y + (h * j) / 24)) return false; return true; })) return c;
  let best: Zone | null = null;
  for (let g = 0; g < w; g += 2) for (let d = 0; g + d < w; d += 2) for (let a = 0; a < h; a += 2) { if (best && (w - g - d) * (h - a) <= best[2] * best[3]) break; for (let b = 0; a + b < h; b += 2) { const z: Zone = [x + g, y + a, w - g - d, h - a - b]; if (best && z[2] * z[3] <= best[2] * best[3]) break; if (c.start[0] < z[0] || c.start[0] > z[0] + z[2] || c.start[1] < z[1] || c.start[1] > z[1] + z[3] || !libre(z)) continue; best = z; break; } }
  return best ? { ...c, tee: best } : c;
}
/** Un parcours prêt à jouer : format commun, départ, flèches. Calcul long (plus d'une seconde pour tous les terrains). */
export const calcule = (c: Course): Course => { const r = serrer(c), s = r === c ? c : depart(r); return s.forces ? degage(elargir({ ...s, forces: s.forces.map((f) => (f.k === 'wind' ? f : { ...f, k: 'boost' as const, f: FLECHES })) })) : s; };
/**
 * Le même, avec les départs et les flèches déjà calculés (prets.ts, écrit par scripts/prets.mjs) : refaire ce calcul à chaque démarrage épuisait
 * le temps de calcul du serveur, qui redémarrait à chaque requête et confirmait chaque tir avec plus d'une seconde de retard.
 */
export const apprete = (c: Course): Course => { const p = PRETS[c.id]; if (!p) return calcule(c); const r = serrer(c); return p[0] || p[1] ? { ...r, ...(p[0] ? { tee: p[0] } : {}), ...(p[1] ? { forces: p[1] } : {}) } : r; };
