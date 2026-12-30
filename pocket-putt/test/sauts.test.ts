import { test } from 'node:test'; import assert from 'node:assert/strict'; import { COURSES, course, EVERY } from '../src/shared/courses.ts'; import { EVENTS } from '../src/shared/events.ts'; import { pickCourses } from '../src/shared/match.ts';
test('aucun saut : plus de plaque sur les terrains joués, les parcours retirés gardent leur nom', () => {
  const ev = [...EVENTS.values()].flatMap((e) => e.courses); assert.ok(ev.length); for (const c of [...COURSES, ...ev]) assert.ok(!c.pads?.length, c.id);
  const old = EVERY.filter((c) => c.old).map((c) => c.id); assert.deepEqual(old, ['catapulte', 'trebuchet', 'tremplin', 'puces']); assert.equal(course('puces').name, 'Le Saut de puce'); for (let i = 0; i < 4000; i++) assert.ok(!pickCourses(3, null, Math.random).some((id) => old.includes(id.split('~')[0])));
});
