// Génère les icônes de l'application à partir du dessin de logo.mjs (à relancer seulement si le dessin change, en augmentant ?v= dans static/index.html et le manifeste).
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; import { icon } from './logo.mjs'; const { chromium } = createRequire('/')('playwright');
mkdirSync('static/icons', { recursive: true }); const b = await chromium.launch();
for (const [n, s, k] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable-512', 512, 0.82], ['apple-touch-icon', 180, 1]]) { const p = await b.newPage({ viewport: { width: s, height: s } }); await p.setContent(`<body style="margin:0"><style>svg{display:block;width:100vw;height:100vh}</style>${icon(k)}</body>`); await p.screenshot({ path: `static/icons/${n}.png` }); await p.close(); }
await b.close();
