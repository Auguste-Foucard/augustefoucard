// Rend les 10 parcours côte à côte (contrôle visuel pendant la création de niveaux).
import esbuild from 'esbuild'; import { createRequire } from 'node:module'; const { chromium } = createRequire('/')('playwright');
const out = process.argv[2] ?? 'courses.png';
const r = await esbuild.build({ stdin: { contents: `import {COURSES,course} from './src/shared/courses.ts';import {EVENTS} from './src/shared/events.ts';import {thumb} from './src/client/render.ts';document.body.style.cssText='margin:0;display:grid;grid-template-columns:repeat(5,380px);gap:6px;background:#222';const EV=${process.argv[3] ? 1 : 0};for(const c of EV?[...EVENTS.get('noel2026').courses,course('potager~noel2026'),course('dunes~noel2026')]:COURSES){const t=thumb(c,380);t.style.width='100%';document.body.append(t)};`, resolveDir: process.cwd() }, bundle: true, write: false });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1930, height: 1250 } });
p.on('pageerror', (e) => console.log(e.message)); await p.setContent('<body></body>'); await p.addScriptTag({ content: r.outputFiles[0].text }); await p.screenshot({ path: out }); await b.close();
