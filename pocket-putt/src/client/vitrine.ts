/**
 * Vitrine d'une balle, en haut de sa fiche : on la tourne au doigt, dans un décor qui suit sa rareté et son univers.
 * Présentation seulement : rien ici ne sert pendant les parties. L'illustration haute définition n'est chargée qu'à l'ouverture de la fiche.
 * Toute balle ajoutée plus tard en profite : sans illustration HD (scripts/hd), elle garde son dessin habituel.
 */
import { ANCIENT, BALL, bare, EPIC, LEGEND, RARITIES, type Ball } from '../shared/data.ts';
import { art, effect, glint } from './balls.ts';
import { AURA, cl, ease, hash, idle, TAU } from './finish.ts';
import { drawRoll, flatSkin, rolled, upright, type Rot } from './render.ts';
import { own, SCENES, spot, treasure, vortex } from './scenes.ts';
declare const __HD__: Record<number, string>;
type Ctx = CanvasRenderingContext2D;
const calm = matchMedia('(prefers-reduced-motion:reduce)'), { sin, cos, min, max, exp, hypot } = Math;
/** Cadrans : leur motif ne doit jamais se lire à l'envers, l'arrière porte donc une seconde face. */
const FACE = new Set(['astrale', 'horloge']);

// ---------------------------------------------------------------- la sphère
const VS = 'attribute vec2 a;varying vec2 p;uniform float e;void main(){p=vec2(a.x,-a.y)*e;gl_Position=vec4(a,0.,1.);}';
/** Lumière fixe, motif qui tourne. `f` : du dessin vu de face (orthographique) à une carte plaquée, pour que le flanc ne s'étire pas. */
const FS = `precision highp float;varying vec2 p;uniform sampler2D T;uniform mat3 m;uniform float px,t,sh,fl;uniform vec3 rim;
vec2 at(vec3 q){float s=length(q.xy),h=s<.001?1.:acos(clamp(abs(q.z),0.,1.))/s;return .5+.5*q.xy*(.56+.375*h*.63662);}
vec3 tx(vec3 n){vec3 q=n*m;vec3 c=texture2D(T,at(q)).rgb;if(fl>.5&&q.z<.14)c=mix(texture2D(T,at(vec3(-q.x,q.y,q.z))).rgb,c,smoothstep(-.14,.14,q.z));return c;}
float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){float l=length(p);if(l>1.+px)discard;float k=min(l,.9995);vec2 d=p*(k/max(l,1e-4));float z=sqrt(1.-k*k);vec3 n=vec3(d,z);
vec3 c=tx(n);float a=lu(c),g=.006;vec2 b=vec2(lu(tx(normalize(n+vec3(g,0.,0.)))),lu(tx(normalize(n+vec3(0.,g,0.)))))-a;vec3 N=normalize(n-vec3(b*1.5*z,0.));
vec3 L=normalize(vec3(-.46,-.62,.68)),H=normalize(L+vec3(0.,0.,1.));float f=dot(N,L)*.5+.5,s=max(dot(N,H),0.),gold=clamp((c.r-c.b)*1.7-.55,0.,1.)*c.g;
vec3 o=c*mix(.5,1.1,smoothstep(.1,.95,f));o+=c*gold*pow(s,9.)*.55+pow(s,46.)*.2*(.35+a);
float r=pow(1.-z,2.6);o+=rim*r*max(0.,dot(n,normalize(vec3(.5,.72,.15))))*.75;
if(sh>0.){float w=dot(p,vec2(.82,.57))-(fract(t*.13)*7.-3.);o+=sh*exp(-w*w*26.)*(.25+a)*vec3(1.,.98,.92);}
vec2 e=p-vec2(-.37,-.56);e=vec2(e.x*.83-e.y*.56,e.x*.56+e.y*.83);e/=vec2(.25,.115);float u=dot(e,e);o=mix(o,vec3(1.),smoothstep(1.,.55,u)*(.62-.3*e.y*.5));
o*=mix(1.,.36,smoothstep(.925,1.,l));float A=clamp((1.-l)/px+.5,0.,1.);gl_FragColor=vec4(o*A,A);}`;
interface Globe { cv: HTMLCanvasElement; gl: WebGLRenderingContext; u: Record<string, WebGLUniformLocation | null>; tex: WebGLTexture }
let globe: Globe | null = null, dead = false;
function make(): Globe | null {
  if (globe && !globe.gl.isContextLost()) return globe; if (dead) return null; const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!gl) { dead = true; return null; }
  const P = gl.createProgram()!; for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const q = gl.createShader(k)!; gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(P, q); } gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { dead = true; return null; } gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u: Globe['u'] = {}; for (const k of ['m', 'px', 't', 'sh', 'fl', 'rim', 'e']) u[k] = gl.getUniformLocation(P, k); const tex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, tex); return (globe = { cv, gl, u, tex });
}
function paint(q: Globe, src: TexImageSource) {
  const gl = q.gl, x = gl.getExtension('EXT_texture_filter_anisotropic'); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4);
}
/** Dessin d'attente, le temps que la haute définition arrive ; c'est aussi le dessin des balles tracées par le jeu, nettes à toute taille. */
function draft(b: Ball): HTMLCanvasElement { if (b.img === undefined) return flatSkin(b, 1024); const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!; g.fillStyle = b.c1; g.fillRect(0, 0, 512, 512); g.translate(256, 256); art(g, b, 262); return c; }

// ---------------------------------------------------------------- l'état de la fiche ouverte
let id = '', rot: Rot = upright(), vx = 0, vy = 0, t0 = 0, last = 0, hold = -1, hx = 0, hy = 0, ht = 0, R = 80, on = false, tries = 0, shown = false, pace = 16, fine = 1;
function open(b: Ball) {
  id = b.id; shown = false; rot = upright(); vx = vy = 0; t0 = last = performance.now(); hold = -1; const q = make(); if (!q) return; paint(q, draft(b)); const src = b.img === undefined ? '' : __HD__[b.img];
  if (src) { const im = new Image(), load = () => { im.src = src + (tries ? '?' + tries : ''); }; im.decoding = 'async'; tries = 0; im.onload = () => { void im.decode().catch(() => 0).then(() => { if (id === b.id && globe) { paint(globe, im); shown = true; } }); }; im.onerror = () => { if (id === b.id && tries++ < 2) setTimeout(load, 900); }; load(); }
}
/** Ferme la vitrine : la mémoire graphique est rendue au téléphone. */
function close() { on = false; id = ''; hold = -1; if (globe) { globe.gl.getExtension('WEBGL_lose_context')?.loseContext(); globe = null; } }
/** État de la vitrine, pour les essais. */
export const vitrineState = () => ({ id, rot: [...rot], speed: hypot(vx, vy), hold, hd: shown, live: !!globe });
/** À appeler quand une fiche de balle est à l'écran. */
export function vitrine() { if (!on && document.querySelector('.sheet .vit')) { on = true; requestAnimationFrame(loop); } }
export const vitrineHtml = (b: Ball) => `<div class="vit r${min(b.rar, ANCIENT)}" style="--c:${RARITIES[b.rar].color}"><canvas data-vit="${b.id}" role="img" aria-label="${b.name}, à faire tourner avec le doigt"></canvas><i></i></div>`;

// La balle se tourne au doigt ; autour d'elle, la fiche défile comme d'habitude (la zone ronde coupe le défilement, voir .vit i).
addEventListener('pointerdown', (e) => { const z = e.target as HTMLElement; if (hold >= 0 || !z.matches?.('.vit i')) return; hold = e.pointerId; hx = e.clientX; hy = e.clientY; ht = e.timeStamp; vx = vy = 0; try { z.setPointerCapture(hold); } catch { /* doigt déjà levé */ } });
addEventListener('pointermove', (e) => { if (e.pointerId !== hold) return; const dx = e.clientX - hx, dy = e.clientY - hy, l = hypot(dx, dy), now = e.timeStamp, dt = max(0.008, (now - ht) / 1000); if (l < 0.01) return; rot = rolled(rot, dx / l, dy / l, l / R); const k = min(1, dt * 18); vx += ((dx / R / dt) - vx) * k; vy += ((dy / R / dt) - vy) * k; hx = e.clientX; hy = e.clientY; ht = now; });
const drop = (e: PointerEvent) => { if (e.pointerId !== hold) return; hold = -1; if (e.timeStamp - ht > 90) vx = vy = 0; const v = hypot(vx, vy); if (v > 14) { vx *= 14 / v; vy *= 14 / v; } }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

// ---------------------------------------------------------------- la mise en scène
const rays = (g: Ctx, x: number, y: number, r: number, n: number, t: number, c: string, a: number) => { g.save(); g.translate(x, y); g.rotate(t); const q = g.createRadialGradient(0, 0, r * 0.15, 0, 0, r); q.addColorStop(0, c); q.addColorStop(1, c + '00'); g.fillStyle = q; g.globalAlpha = a; g.beginPath(); for (let i = 0; i < n; i++) { const w = (i / n) * TAU, d = (0.3 + 0.16 * (i % 2)) * (TAU / n) * 0.9; g.moveTo(0, 0); g.lineTo(cos(w - d) * r, sin(w - d) * r); g.lineTo(cos(w + d) * r, sin(w + d) * r); g.closePath(); } g.fill(); g.restore(); };
/** Les petits motifs de la balle montent lentement derrière elle. */
function drift(g: Ctx, b: Ball, w: number, h: number, t: number, n: number, z: number, a: number) {
  const q = AURA[b.id]; g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < n; i++) { const u = (t * (0.05 + 0.05 * hash(i + 3)) + hash(i * 7.1)) % 1, x = w * (0.04 + 0.92 * hash(i * 3.7 + 1)) + 9 * sin(t * 0.9 + i * 2), y = h * (1.06 - 1.12 * u), k = a * sin(u * Math.PI) * (0.5 + 0.5 * hash(i + 9)); if (!q) { spot(g, b.c2, x, y, 4 + 5 * hash(i), k); continue; } const s = z * (0.55 + 0.6 * hash(i + 5)) * (0.1 + q[2]) * 0.85; g.save(); g.globalAlpha = k; g.translate(x, y); g.rotate(0.5 * sin(t * 0.7 + i)); g.scale(s, s); q[0](g, hash(i * 3.3 + 1), i); g.restore(); }
  g.globalAlpha = 1;
}
const SKY: [string, string][] = [['#6fb9ff', '#1a5cc4'], ['#4fa4f5', '#123f9c'], ['#5a3bc4', '#141a5e'], ['#ffc23a', '#141040'], ['#4a1d96', '#0b0824'], ['#3a1030', '#05040f']];
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mix = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
/** À partir de légendaire, le ciel prend les couleurs de la balle, assez sombre pour la laisser ressortir. */
const sky = (b: Ball, lv: number) => lv < LEGEND ? SKY[lv] : [mix(mix(b.c1, lv === LEGEND ? '#3f7cf0' : b.c2, lv === LEGEND ? 0.35 : 0.45), SKY[lv][1], 0.36), mix(b.c1, SKY[lv][1], 0.72)];
function scene(g: Ctx, b: Ball, w: number, h: number, t: number, px: number) {
  const r = min(b.rar, ANCIENT), simple = bare(b), lv = simple ? 1 : r, cx = w / 2, cy = h * 0.5, k = ease(cl(t / [0.5, 0.7, 1, 1.5, 2, 2.6][lv])), y = cy + (calm.matches ? 0 : sin(t * 1.3) * 2.5), own2 = SCENES[b.id];
  const S = sky(b, lv), G = g.createRadialGradient(cx, cy * 0.9, 4, cx, cy, max(w, h) * 0.66); G.addColorStop(0, S[0]); G.addColorStop(1, S[1]); g.fillStyle = G; g.fillRect(0, 0, w, h); if (lv > LEGEND) spot(g, b.c2, cx, cy, R * 2.6, 0.3); g.globalAlpha = 1;
  const q = { g, w, h, cx, cy, s: R * 0.76, k: k * (0.86 + 0.05 * sin(t * 0.6)), t, v: 0.92 * cl(t / 0.35) };
  if (lv === 0) spot(g, '#ffffff', cx, cy - R * 0.3, R * 2.1, 0.42);
  else if (lv === 1) { spot(g, '#dff2ff', cx, cy - R * 0.2, R * 2.1, 0.42); rays(g, cx, cy, R * 2.5, 9, t * 0.07, '#dff2ff', 0.17 * k); if (simple) drift(g, b, w, h, t, 12, R, 0.55); }
  else if (lv === EPIC) { rays(g, cx, cy, R * 2.7, 10, t * 0.09, b.c2, 0.2 * k); drift(g, b, w, h, t, 16, R, 0.62); const u = (t * 0.28) % 1; g.globalAlpha = 0.5 * (1 - u) * k; g.strokeStyle = b.c2; g.lineWidth = 2.5 * (1 - u) + 0.5; g.beginPath(); g.arc(cx, cy, R * (1.05 + 1.3 * u), 0, TAU); g.stroke(); }
  else {
    g.save(); if (own2) own2(q); else { if (lv === LEGEND) { treasure({ ...q, k: q.k * 0.45, v: q.v * 0.22 }); g.restore(); g.save(); } else { stars(g, w, h, t, 46); vortex({ ...q, k: q.k * 0.45, v: q.v * 0.75 }, b); g.restore(); g.save(); } own(b)({ ...q, k: 0.3 + 0.35 * k, v: q.v * 0.6 }); } g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (lv === LEGEND) { rays(g, cx, cy, R * 2.7, 12, t * 0.1, mix(b.c2, '#ffe9a8', 0.5), 0.24 * k); drift(g, b, w, h, t, 7, R, 0.6); }
    if (lv === ANCIENT) { // le grand jeu : faisceaux qui balaient le décor, deux anneaux gravés, et une onde qui repart de la balle
      g.globalCompositeOperation = 'lighter'; for (const d of [-1, 1]) { const a = d * (0.5 + 0.22 * sin(t * 0.5 + d)), X = cx + d * w * 0.42, G = g.createLinearGradient(X, h, X - sin(a) * h * 1.1, 0); G.addColorStop(0, b.c2 + '66'); G.addColorStop(1, b.c2 + '00'); g.globalAlpha = 0.5 * k; g.fillStyle = G; g.beginPath(); g.moveTo(X - 7, h); g.lineTo(X - sin(a) * h * 1.2 - 34, -10); g.lineTo(X - sin(a) * h * 1.2 + 34, -10); g.lineTo(X + 7, h); g.fill(); } g.globalCompositeOperation = 'source-over';
      for (const [f, n, d] of [[1.42, 28, 1], [1.55, 12, -1]] as const) { g.save(); g.translate(cx, cy); g.rotate(t * 0.12 * d); g.globalAlpha = 0.75 * k; g.strokeStyle = b.c2; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, R * f, 0, TAU * k); g.stroke(); g.lineWidth = 2; g.beginPath(); for (let i = 0; i < n * k; i++) { const a = (i / n) * TAU, l = i % 2 ? 0.035 : 0.075; g.moveTo(cos(a) * R * f, sin(a) * R * f); g.lineTo(cos(a) * R * (f + l), sin(a) * R * (f + l)); } g.stroke(); g.restore(); }
      const u = (t % 4.6) / 1.5; if (u < 1 && t > 1) { g.globalAlpha = (1 - u) ** 1.5 * 0.8; g.strokeStyle = '#fff'; g.lineWidth = 5 * (1 - u) + 0.5; g.beginPath(); g.arc(cx, cy, R * (1 + 2.1 * ease(u)), 0, TAU); g.stroke(); }
    }
  }
  // un voile plus sombre juste derrière la balle : elle se détache toujours du décor
  g.globalAlpha = 1; if (lv >= LEGEND) { const d = g.createRadialGradient(cx, y, R * 0.9, cx, y, R * 1.45); d.addColorStop(0, 'rgba(6,5,20,.55)'); d.addColorStop(1, 'rgba(6,5,20,0)'); g.fillStyle = d; g.fillRect(cx - R * 1.5, y - R * 1.5, R * 3, R * 3); }
  else { g.fillStyle = 'rgba(6,20,70,.28)'; g.beginPath(); g.ellipse(cx, cy + R * 1.22, R * 0.72, R * 0.1, 0, 0, TAU); g.fill(); }
  g.save(); g.translate(cx, y); effect(g, b, R, t, 0.9, true); g.restore();
  const n = Math.ceil(R * 2.04 * px), z = globe; if (z) { const { gl, u } = z, e = 1.02; if (z.cv.width !== n) { z.cv.width = z.cv.height = n; } gl.viewport(0, 0, n, n); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniformMatrix3fv(u.m, false, rot); gl.uniform1f(u.e, e); gl.uniform1f(u.px, (2 * e) / n); gl.uniform1f(u.t, t); gl.uniform1f(u.sh, calm.matches ? 0 : [0, 0.3, 0.26, 0.34, 0.26, 0.34][lv]); gl.uniform1f(u.fl, FACE.has(b.id) ? 1 : 0); const c = b.rar > 1 ? b.c2 : '#a8dcff'; gl.uniform3f(u.rim, ...([1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number])); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); g.drawImage(z.cv, cx - R * e, y - R * e, R * 2 * e, R * 2 * e); }
  else drawRoll(g, b, cx, y, R, [rot], 1, true);
  // devant la balle, les effets ne débordent jamais sur elle
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.arc(cx, y, R * 0.985, 0, TAU, true); g.clip('evenodd'); g.translate(cx, y); effect(g, b, R, t, 0.9, false); if (!simple) idle(g, b, R, t, k, 1.38); g.restore();
  if (lv >= 1) for (let i = 0; i < 1 + lv; i++) { const v = (t * 0.45 + i * 0.29) % 1, c = Math.floor(t * 0.45 + i * 0.29), a = i * 2.4 + c * 1.7; glint(g, cx + cos(a) * R * (1.16 + 0.5 * hash(c + i)), cy + sin(a) * R * (1.14 + 0.3 * hash(c + i)), 8 * sin(v * Math.PI), lv === LEGEND ? '#ffe9a8' : '#ffffff', 0.9 * sin(v * Math.PI)); }
  g.globalAlpha = 1;
}
const stars = (g: Ctx, w: number, h: number, t: number, n: number) => { g.fillStyle = '#fff'; for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + 0.55 * Math.abs(sin(t * (0.5 + hash(i)) + i)); const s = 0.6 + 1.2 * hash(i + 4) ** 3; g.beginPath(); g.arc(w * hash(i * 1.7), h * hash(i * 2.9 + 3), s, 0, TAU); g.fill(); } g.globalAlpha = 1; };
function loop(now: number) {
  const c = document.querySelector<HTMLCanvasElement>('.sheet .vit canvas'); if (!c) { close(); return; } requestAnimationFrame(loop); const b = BALL.get(c.dataset.vit!)!; if (id !== b.id || (globe && globe.gl.isContextLost())) { if (globe?.gl.isContextLost()) globe = null; open(b); }
  const w = c.clientWidth, h = c.clientHeight; if (!w || !h || document.hidden) return; const gap = now - last; if (gap > 0 && gap < 250) pace += (gap - pace) * 0.05; if (pace > 30 && fine > 0.6) { fine -= 0.2; pace = 16; } // téléphone à la peine : le dessin s'allège, la balle reste fluide
  const d = min(3, max(2, devicePixelRatio || 1)) * fine, px = min(2, d); if (c.width !== Math.round(w * px) || c.height !== Math.round(h * px)) { c.width = Math.round(w * px); c.height = Math.round(h * px); }
  R = min(h * 0.315, w * 0.25); const z = c.nextElementSibling as HTMLElement, D = Math.round(R * 2.1) + 'px'; if (z.style.width !== D) z.style.width = z.style.height = D; const dt = min(0.05, (now - last) / 1000); last = now; if (c.getBoundingClientRect().bottom < 0) return;
  // élan du doigt, puis retour tranquille à la rotation lente
  if (hold < 0) { const t = (now - t0) / 1000, a = calm.matches ? 0 : 0.42 * cl((t - 1.1) / 1.2), f = exp(-1.9 * dt); vx = a + (vx - a) * f; vy *= f; const v = hypot(vx, vy); if (v > 0.001) rot = rolled(rot, vx / v, vy / v, v * dt); }
  const g = c.getContext('2d')!; g.setTransform(px, 0, 0, px, 0, 0); g.globalAlpha = 1; scene(g, b, w, h, calm.matches ? 3 : max(0, now - t0) / 1000, d);
}
