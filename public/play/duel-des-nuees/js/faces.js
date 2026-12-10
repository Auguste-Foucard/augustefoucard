// Visages peints : grands yeux expressifs façon dessin animé, dessinés sur canvas pour chaque expression.

/**
 * style: {
 *   iris: [haut, bas], line: couleur du trait, eyeW, eyeH, eyeY, eyeX, lashes, brow, browW, blush, mouthY,
 *   fierce: sourcils plus marqués, round: yeux ronds (champignon), pupil
 * }
 */
export function facePainter(style) {
  const S = {
    iris: ['#1d4fa8', '#7fd8ff'], line: '#2a2040', eyeW: 30, eyeH: 40, eyeY: 138, eyeX: 42,
    lashes: true, brow: '#3b2f55', browW: 5, blush: 'rgba(255,120,140,0.45)', mouthY: 196,
    fierce: 0, round: false, pupil: '#121028', mouth: '#7a2433', tongue: '#ff8a9a', teeth: false,
    ...style,
  };
  return (g, w, h, expr) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2;
    g.lineCap = 'round'; g.lineJoin = 'round';
    // Joues
    if (S.blush) {
      for (const sx of [-1, 1]) {
        const x = cx + sx * (S.eyeX + 10), y = S.eyeY + S.eyeH * 0.62;
        const r = g.createRadialGradient(x, y, 0, x, y, 20);
        r.addColorStop(0, S.blush); r.addColorStop(1, 'rgba(255,120,140,0)');
        g.fillStyle = r; g.beginPath(); g.ellipse(x, y, 22, 12, 0, 0, Math.PI * 2); g.fill();
      }
    }
    const E = {
      neutral: { open: 1, brow: 0, mouth: 'smile' },
      blink: { open: 0, brow: 0, mouth: 'smile' },
      focus: { open: 0.72, brow: -0.25, mouth: 'flat' },
      attack: { open: 0.8, brow: -0.5, mouth: 'shout' },
      hurt: { open: -1, brow: 0.4, mouth: 'wobble' },
      happy: { open: -2, brow: 0.2, mouth: 'grin' },
      ko: { open: -3, brow: 0.3, mouth: 'o' },
      smug: { open: 0.55, brow: 0.1, mouth: 'smirk' },
      surprised: { open: 1.15, brow: 0.5, mouth: 'o' },
      sad: { open: 0.65, brow: 0.6, mouth: 'frown' },
    }[expr] || { open: 1, brow: 0, mouth: 'smile' };
    const fierce = S.fierce;
    for (const sx of [-1, 1]) {
      const ex = cx + sx * S.eyeX, ey = S.eyeY;
      const ew = S.eyeW, eh = S.round ? S.eyeW : S.eyeH;
      g.strokeStyle = S.line;
      if (E.open > 0) {
        const lidTop = ey - eh / 2 + eh * (1 - Math.min(E.open, 1)) * 0.95;
        const tilt = (-E.brow * 0.25 + fierce * 0.18) * sx; // paupière inclinée (regard déterminé)
        g.save();
        g.beginPath();
        g.moveTo(ex - ew, lidTop + tilt * ew * -1);
        g.lineTo(ex + ew, lidTop + tilt * ew);
        g.lineTo(ex + ew, ey + eh);
        g.lineTo(ex - ew, ey + eh);
        g.closePath();
        g.clip();
        const scale = E.open > 1 ? 1.08 : 1;
        // Blanc de l'œil
        g.fillStyle = '#ffffff';
        g.beginPath(); g.ellipse(ex, ey, (ew / 2) * scale, (eh / 2) * scale, 0, 0, Math.PI * 2); g.fill();
        // Iris en dégradé
        const iw = ew * (S.round ? 0.42 : 0.4) * scale, ih = eh * (S.round ? 0.42 : 0.44) * scale;
        const iy = ey + eh * 0.04;
        const gr = g.createLinearGradient(ex, iy - ih, ex, iy + ih);
        gr.addColorStop(0, S.iris[0]); gr.addColorStop(1, S.iris[1]);
        g.fillStyle = gr;
        g.beginPath(); g.ellipse(ex - sx * 1.5, iy, iw, ih, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = S.pupil;
        g.beginPath(); g.ellipse(ex - sx * 1.5, iy + ih * 0.08, iw * 0.48, ih * 0.52, 0, 0, Math.PI * 2); g.fill();
        // Reflets
        g.fillStyle = 'rgba(255,255,255,0.95)';
        g.beginPath(); g.ellipse(ex - iw * 0.35, iy - ih * 0.42, iw * 0.38, ih * 0.3, -0.4, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(ex + iw * 0.38, iy + ih * 0.42, iw * 0.16, ih * 0.13, 0, 0, Math.PI * 2); g.fill();
        g.restore();
        // Contour de l'œil et paupière supérieure épaisse
        g.lineWidth = 3;
        g.beginPath(); g.ellipse(ex, ey, ew / 2 * (E.open > 1 ? 1.08 : 1), eh / 2 * (E.open > 1 ? 1.08 : 1), 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
        g.lineWidth = S.lashes ? 6 : 4.5;
        g.beginPath();
        g.moveTo(ex - ew * 0.56, lidTop + (E.open < 1 ? 0 : eh * 0.22) - tilt * ew * 0.5);
        g.quadraticCurveTo(ex, lidTop - (E.open < 1 ? 2 : eh * 0.04), ex + ew * 0.56, lidTop + (E.open < 1 ? 0 : eh * 0.22) + tilt * ew * 0.5);
        g.stroke();
        if (S.lashes) {
          g.lineWidth = 4;
          const ox = ex + sx * ew * 0.56, oy = lidTop + (E.open < 1 ? 0 : eh * 0.22) + tilt * ew * 0.5 * sx;
          g.beginPath(); g.moveTo(ox, oy); g.quadraticCurveTo(ox + sx * 8, oy - 4, ox + sx * 12, oy - 11); g.stroke();
          g.beginPath(); g.moveTo(ox - sx * 4, oy - 3); g.lineTo(ox + sx * 4, oy - 12); g.stroke();
        }
      } else if (E.open === 0) {
        // Yeux fermés (clignement)
        g.lineWidth = 5;
        g.beginPath(); g.moveTo(ex - ew * 0.5, ey + 4); g.quadraticCurveTo(ex, ey + 12, ex + ew * 0.5, ey + 4); g.stroke();
        if (S.lashes) { g.lineWidth = 3.5; g.beginPath(); g.moveTo(ex + sx * ew * 0.5, ey + 4); g.lineTo(ex + sx * (ew * 0.5 + 9), ey); g.stroke(); }
      } else if (E.open === -1) {
        // > <
        g.lineWidth = 5.5;
        g.beginPath();
        g.moveTo(ex - sx * ew * 0.45, ey - eh * 0.22);
        g.lineTo(ex + sx * ew * 0.3, ey);
        g.lineTo(ex - sx * ew * 0.45, ey + eh * 0.22);
        g.stroke();
      } else if (E.open === -2) {
        // ^ ^ joyeux
        g.lineWidth = 5.5;
        g.beginPath(); g.moveTo(ex - ew * 0.5, ey + 6); g.quadraticCurveTo(ex, ey - 14, ex + ew * 0.5, ey + 6); g.stroke();
      } else {
        // KO : spirales
        g.lineWidth = 3.5;
        g.beginPath();
        for (let a = 0; a < Math.PI * 5; a += 0.2) {
          const r = 1 + a * 2.2;
          const x = ex + Math.cos(a * sx) * r, y = ey + Math.sin(a * sx) * r;
          a === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
        }
        g.stroke();
      }
      // Sourcils
      if (S.brow) {
        const by = ey - (S.round ? S.eyeW : S.eyeH) * 0.78 - E.brow * 8;
        const inner = (-E.brow * 9 + fierce * 7);
        g.strokeStyle = S.brow; g.lineWidth = S.browW;
        g.beginPath();
        g.moveTo(ex - sx * ew * 0.55, by + inner);
        g.quadraticCurveTo(ex, by - 5 + inner * 0.2, ex + sx * ew * 0.6, by + 2 - E.brow * 3);
        g.stroke();
      }
    }
    // Bouche
    const my = S.mouthY;
    g.strokeStyle = S.line; g.lineWidth = 3.5;
    switch (E.mouth) {
      case 'smile':
        g.beginPath(); g.moveTo(cx - 9, my); g.quadraticCurveTo(cx, my + 7, cx + 9, my); g.stroke(); break;
      case 'flat':
        g.beginPath(); g.moveTo(cx - 7, my + 2); g.quadraticCurveTo(cx, my + 4, cx + 7, my + 1); g.stroke(); break;
      case 'smirk':
        g.beginPath(); g.moveTo(cx - 9, my + 2); g.quadraticCurveTo(cx + 2, my + 6, cx + 11, my - 3); g.stroke(); break;
      case 'frown':
        g.beginPath(); g.moveTo(cx - 8, my + 5); g.quadraticCurveTo(cx, my - 2, cx + 8, my + 5); g.stroke(); break;
      case 'wobble':
        g.beginPath(); g.moveTo(cx - 12, my + 3);
        for (let i = 0; i <= 6; i++) g.lineTo(cx - 12 + i * 4, my + 3 + (i % 2 ? -3 : 3));
        g.stroke(); break;
      case 'o':
        g.fillStyle = S.mouth; g.beginPath(); g.ellipse(cx, my + 4, 6, 8, 0, 0, Math.PI * 2); g.fill(); g.stroke(); break;
      case 'grin':
      case 'shout': {
        const wd = E.mouth === 'shout' ? 15 : 14, ht = E.mouth === 'shout' ? 16 : 11;
        g.fillStyle = S.mouth;
        g.beginPath(); g.moveTo(cx - wd, my - 2); g.quadraticCurveTo(cx, my + ht * 2, cx + wd, my - 2); g.closePath(); g.fill();
        g.fillStyle = S.tongue;
        g.beginPath(); g.ellipse(cx, my + ht * 0.75, wd * 0.5, ht * 0.32, 0, 0, Math.PI * 2); g.fill();
        if (S.teeth || E.mouth === 'shout') {
          g.fillStyle = '#fff';
          g.beginPath(); g.moveTo(cx - wd + 3, my - 1); g.lineTo(cx + wd - 3, my - 1); g.lineTo(cx + wd - 6, my + 4); g.lineTo(cx - wd + 6, my + 4); g.fill();
        }
        g.beginPath(); g.moveTo(cx - wd, my - 2); g.quadraticCurveTo(cx, my + ht * 2, cx + wd, my - 2); g.closePath(); g.stroke();
        break;
      }
    }
    if (S.extra) S.extra(g, w, h, expr, cx);
  };
}
