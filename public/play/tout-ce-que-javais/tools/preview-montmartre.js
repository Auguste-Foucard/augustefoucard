import { montmartre } from '../js/art/montmartre.js';
export default async function (g, { bake, paperTexture }) {
  const m = montmartre();
  const back = await bake(m.back, 1600, 1000, 1);
  const street = await bake(m.street, 1600, 1000, 1);
  g.drawImage(back, 0, 0); g.drawImage(street, 0, 0);
  g.globalCompositeOperation = 'lighter';
  for (const [x, y, r] of m.lights) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,214,150,0.55)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (const [x, y, s] of m.bulbs) { const r = 6 + s * 10; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,230,170,0.9)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.globalCompositeOperation = 'multiply';
  const p = paperTexture(800, 500); g.globalAlpha = 0.35; g.drawImage(p, 0, 0, 1600, 1000);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
