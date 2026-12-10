// Pièces et textures communes aux personnages.
import * as THREE from '../three.js';
import { canvasTexture } from '../materials.js';
import * as G from '../geo.js';

/** Flocon dessiné (motifs de tissu, emblèmes). */
export function drawSnowflake(g, x, y, r, color, lw = 2) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.stroke();
    g.beginPath(); g.moveTo(0, -r * 0.55); g.lineTo(-r * 0.22, -r * 0.75); g.moveTo(0, -r * 0.55); g.lineTo(r * 0.22, -r * 0.75); g.stroke();
  }
  g.restore();
}

/** Tissu peint : couleur de base, dégradé doux, ourlet et motif. */
export function fabric({ base, dark, hem = null, hemSize = 0.14, motif = null, motifColor = 'rgba(255,255,255,0.7)', count = 5, w = 256, h = 256 }) {
  return canvasTexture(w, h, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, dark); gr.addColorStop(0.6, base); gr.addColorStop(1, base);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (motif === 'snow') {
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5) * (w / count), y = h * (0.32 + (i % 2) * 0.16);
        drawSnowflake(g, x, y, w / count * 0.26, motifColor, 3);
      }
    } else if (motif === 'flame') {
      g.fillStyle = motifColor;
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5) * (w / count);
        g.beginPath(); g.moveTo(x - 14, h * 0.22); g.quadraticCurveTo(x - 6, h * 0.5, x, h * 0.62); g.quadraticCurveTo(x + 6, h * 0.5, x + 14, h * 0.22); g.quadraticCurveTo(x, h * 0.35, x - 14, h * 0.22); g.fill();
      }
    } else if (motif === 'leaf') {
      g.strokeStyle = motifColor; g.lineWidth = 3;
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5) * (w / count);
        g.beginPath(); g.ellipse(x, h * 0.45, 9, 22, 0.3, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(x - 5, h * 0.6); g.lineTo(x + 5, h * 0.3); g.stroke();
      }
    }
    if (hem) {
      g.fillStyle = hem; g.fillRect(0, 0, w, h * hemSize);
      g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, h * hemSize, w, 3);
    }
  });
}

/** Collier de fourrure : anneau de petites boules duveteuses. */
export function furRing(rig, parent, mat, { r = 0.2, y = 0, count = 10, size = 0.08, back = 1.25, z = 0, sx = 1, front = 1 }) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const isBack = Math.cos(a) < -0.2;
    const s = size * (isBack ? back : front) * (0.9 + ((i * 37) % 7) / 30);
    out.push(rig.part(parent, G.sphere(14), mat, {
      p: [Math.sin(a) * r * sx, y + (isBack ? s * 0.25 : 0), Math.cos(a) * r + z],
      s: [s * 1.15, s * 0.9, s],
    }));
  }
  return out;
}

/** Texture lave / roche fissurée pour les gantelets du berserker. */
export function lavaRock({ base = '#3a2a2e', crack = '#ffb347', glow = '#ff6a1f' } = {}) {
  const map = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.04})`;
      g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 20, 0, Math.PI * 2); g.fill();
    }
    drawCracks(g, w, h, crack, glow);
  });
  const emissive = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    drawCracks(g, w, h, crack, glow);
  });
  return { map, emissive };
}
function drawCracks(g, w, h, crack, glow) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 9; i++) {
    let x = rnd() * w, y = rnd() * h;
    const pts = [[x, y]];
    for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 70; y += (rnd() - 0.3) * 50; pts.push([x, y]); }
    for (const [lw, col] of [[10, glow], [4, crack]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.globalAlpha = lw > 5 ? 0.45 : 1;
      g.beginPath(); pts.forEach(([px, py], j) => (j ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke();
    }
    g.globalAlpha = 1;
  }
}

/** Lathe partiel (cape, chapeau ouvert). */
export function partialLathe(points, seg = 20, phiStart = 0, phiLength = Math.PI * 2) {
  const src = points[0][1] > points[points.length - 1][1] ? [...points].reverse() : points;
  const ctrl = src.map(([r, y]) => new THREE.Vector2(r, y));
  const pts = new THREE.SplineCurve(ctrl).getPoints(points.length * 4);
  const g = new THREE.LatheGeometry(pts, seg, phiStart, phiLength);
  g.computeVertexNormals();
  return g;
}

/** Bras standard : épaule, coude, main. Retourne les articulations. */
export function arm(rig, side, parent, { x, y, z = 0, upper, fore, hand, sleeve, cuff, upperLen = 0.22, foreLen = 0.2, r = 0.05, handSize = 0.065, restZ = 0.12 }) {
  const s = side === 'L' ? 1 : -1;
  const sh = rig.joint('sh' + side, parent, x * s, y, z, 0, 0, restZ * s);
  rig.part(sh, G.capsule(r, upperLen * 0.7, 10), upper, { p: [0, -upperLen * 0.5, 0] });
  if (sleeve) rig.part(sh, G.sphere(16), sleeve, { p: [0, -0.03, 0], s: [r * 1.9, r * 2.1, r * 1.9] });
  const el = rig.joint('el' + side, sh, 0, -upperLen, 0);
  rig.part(el, G.capsule(r * 0.95, foreLen * 0.7, 10), fore, { p: [0, -foreLen * 0.5, 0] });
  if (cuff) rig.part(el, G.torus(r * 1.25, r * 0.75, 14, 8), cuff, { p: [0, -foreLen * 0.15, 0], r: [Math.PI / 2, 0, 0] });
  const ha = rig.joint('ha' + side, el, 0, -foreLen, 0);
  rig.part(ha, G.sphere(14), hand, { p: [0, -handSize * 0.6, 0], s: [handSize, handSize * 1.08, handSize * 0.9] });
  rig.part(ha, G.sphere(10), hand, { p: [s * -handSize * 0.55, -handSize * 0.35, handSize * 0.45], s: handSize * 0.42 });
  return { sh, el, ha };
}

/** Jambe standard : hanche, genou, pied. */
export function leg(rig, side, { x, thighLen = 0.3, shinLen = 0.3, r = 0.07, thigh, shin, foot, footSize = [0.085, 0.06, 0.14], cuff = null }) {
  const s = side === 'L' ? 1 : -1;
  const lg = rig.joint('leg' + side, 'hips', x * s, -0.02, 0);
  rig.part(lg, G.capsule(r, thighLen * 0.7, 10), thigh, { p: [0, -thighLen * 0.5, 0] });
  const kn = rig.joint('knee' + side, lg, 0, -thighLen, 0);
  rig.part(kn, G.capsule(r * 0.95, shinLen * 0.75, 10), shin, { p: [0, -shinLen * 0.5, 0] });
  if (cuff) rig.part(kn, G.torus(r * 1.35, r * 0.75, 16, 8), cuff, { p: [0, -0.04, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 1.4] });
  const ft = rig.joint('foot' + side, kn, 0, -shinLen, 0);
  rig.part(ft, G.sphere(16), foot, { p: [0, -footSize[1] * 0.3, footSize[2] * 0.35], s: footSize });
  return { lg, kn, ft };
}
