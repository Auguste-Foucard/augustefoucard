// Calcule une fois pour toutes le départ et les flèches de chaque terrain. À relancer après tout changement de terrain (`node scripts/prets.mjs`) ; `--check` vérifie seulement.
import { readFileSync, writeFileSync } from 'node:fs';
const f = new URL('../src/shared/prets.ts', import.meta.url), vide = "import type { Course, Force } from './course.ts';\n";
const { serrer } = await import('../src/shared/course.ts'), { calcule } = await import('../src/shared/couloirs.ts'), { BRUTS, TIES } = await import('../src/shared/courses.ts'), { EVENTS_BRUTS } = await import('../src/shared/events.ts');
const tous = [...BRUTS, ...TIES, ...EVENTS_BRUTS]; if (new Set(tous.map((c) => c.id)).size !== tous.length) throw new Error('identifiant de terrain en double');
const l = tous.map((c) => { const k = calcule(c), r = serrer(c); return `  ${JSON.stringify(c.id)}: ${JSON.stringify([JSON.stringify(k.tee) === JSON.stringify(r.tee) ? 0 : k.tee, JSON.stringify(k.forces) === JSON.stringify(r.forces) ? 0 : k.forces])},`; });
const t = vide + "/** Écrit par scripts/prets.mjs, ne pas modifier à la main : [départ, flèches] de chaque terrain, 0 quand rien ne change. */\nexport const PRETS: Record<string, [Course['tee'] | 0, Force[] | 0]> = {\n" + l.join('\n') + '\n};\n';
if (process.argv.includes('--check')) { if (readFileSync(f, 'utf8') !== t) { console.error('Terrains modifiés : lance « node scripts/prets.mjs » puis recommence.'); process.exit(1); } } else { writeFileSync(f, t); console.log(l.length, 'terrains,', Math.round(t.length / 1024), 'Ko'); }
