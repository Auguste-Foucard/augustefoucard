import { himBack, herBody, herHead, herFace } from '../js/art/people.js';
export default async function (g, { bake, paperTexture, q }) {
  g.fillStyle = '#efe6da'; g.fillRect(0, 0, 1600, 1000);
  const him = await bake(himBack(), 700, 760, 1);
  g.drawImage(him, 20, 240);
  const body = await bake(herBody(), 420, 640, 1);
  const head = await bake(herHead(), 420, 640, 1);
  let x = 720;
  for (const e of ['neutral', 'look', 'smile', 'away', 'down']) {
    const face = await bake(herFace(e), 420, 640, 1);
    g.save(); g.translate(x, 380); g.scale(0.85, 0.85);
    g.drawImage(body, 0, 0); g.drawImage(head, 0, 0); g.drawImage(face, 0, 0);
    g.restore();
    x += 170;
  }
  // gros plan sur le visage
  const face = await bake(herFace(q.get('e') || 'look'), 420, 640, 2.5);
  const headB = await bake(herHead(), 420, 640, 2.5);
  g.save(); g.translate(760, -180); g.scale(1.25, 1.25);
  g.drawImage(headB, 0, 0, 420, 640); g.drawImage(face, 0, 0, 420, 640);
  g.restore();
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.3; g.drawImage(paperTexture(800, 500), 0, 0, 1600, 1000); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
