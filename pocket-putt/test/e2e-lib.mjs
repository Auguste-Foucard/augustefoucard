import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { think } from '../src/shared/ai.ts'; import { forceOf } from '../src/shared/data.ts'; import { course } from '../src/shared/courses.ts';
export const { chromium, webkit, devices } = createRequire('/')('playwright');
export const URL0 = process.env.URL ?? 'http://localhost:8787/essai-local-0000/';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const log = (...a) => console.log(new Date().toISOString().slice(14, 19), ...a);
export const uniq = (p) => p + Math.random().toString(36).slice(2, 7);
export async function player(browser, name, o = {}) {
  const ctx = await browser.newContext(o.desktop ? { viewport: { width: 1280, height: 800 } } : { ...devices[o.device ?? 'iPhone 13'], defaultBrowserType: undefined, ...o.ctx }), page = await ctx.newPage(); if (!o.tuto) await page.addInitScript(() => { try { localStorage.setItem('ppl.tuto', '1'); } catch { /* page vide */ } }); /* un seul essai suit le tutoriel */ if (!o.reveal) await page.addInitScript(() => setInterval(() => document.querySelector('#tfx [data-n]')?.click(), 120)); /* les titres gagnés en route ne gênent pas les autres essais */ const p = { ctx, page, name, errors: [] };
  page.on('pageerror', (e) => { p.errors.push(e.message); log(name, 'ERREUR', e.message, e.stack?.split('\n')[1]); }); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/AudioContext|ERR_|status of 4|GL Driver Message/.test(m.text())) { p.errors.push(m.text()); log(name, m.type(), m.text()); } });
  p.tap = async (sel, t = 8000) => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: t }); if (o.desktop) await l.click(); else await l.tap(); };
  p.a = (a, t) => p.tap(`[data-a="${a}"]`, t); p.state = (f, arg) => page.evaluate(f, arg); p.shot = (n) => page.screenshot({ path: `${process.env.SHOTS ?? '.'}/${n}.png` });
  p.wait = (f, arg, t = 20000) => page.waitForFunction(f, arg, { timeout: t });
  /** Ouvre le coffre affiché : un toucher par objet, puis la balle s'il y en a une. Rend le nombre d'étapes et leurs textes. */
  p.unbox = async (snap) => { await page.waitForSelector('#unbox'); const seen = []; for (let k = 0; k < 40; k++) { if (await page.locator('#unbox.open').count()) break; const t = await p.state(() => document.querySelector('#unbox.loot .tx')?.textContent ?? ''); if (t && t !== seen.at(-1)) { seen.push(t); await sleep(700); if (snap) await p.shot(`${snap}-${seen.length}`); } if (await page.locator('#unbox.loot:not(.open)').count()) await page.touchscreen.tap(195, 300); await sleep(330); } await page.waitForSelector('#unbox.open', { timeout: 7000 }); const last = await p.state(() => document.querySelector('#unbox.loot .tx, #unbox .inf').textContent); if (last !== seen.at(-1)) seen.push(last); if (snap) { await sleep(900); await p.shot(`${snap}-fin`); } return seen; };
  p.signup = async (hash = '') => { await page.goto(URL0 + hash); await page.fill('#name', name); await page.fill('#pw', 'motdepasse'); await page.click('.btn.big'); await page.waitForSelector('.bigcode'); p.key = (await page.textContent('.bigcode')).replace(/-/g, ''); await page.click('.btn.big'); await p.wait(() => !!__ppl.S.me); };
  /** Vise vraiment avec le doigt (événements tactiles/pointeur sur le canvas). */
  p.drag = async (dx, dy, hold) => {
    await p.seat();
    // Le geste part toujours du milieu de l'écran, jamais de la balle.
    const g = await p.state(() => { const G = __ppl.game, pl = G.canPlace(), x = innerWidth / 2, y = innerHeight / 2; return { x, y, max: G.span(y), dead: pl ? 18 : 12, vmax: (G.m.slots[G.me] ?? G.m.slots[0]).P.vmax }; }), { x, y, max, dead, vmax } = g, course1 = (n) => Math.sqrt(0.09 + 0.0044 * n) - 0.3, u = Math.min(1, course1(forceOf((vmax * Math.hypot(dx, dy)) / 1000)) / course1(forceOf(vmax))), L = dead + u * (max - dead), l = Math.hypot(dx, dy) || 1, ex = x - (dx / l) * L, ey = y - (dy / l) * L;
    if (!p.cdp && !o.desktop) p.cdp = await ctx.newCDPSession(page); const T = async (t, X, Y) => o.desktop ? (t === 'touchStart' ? (await page.mouse.move(X, Y), page.mouse.down()) : t === 'touchEnd' ? page.mouse.up() : page.mouse.move(X, Y)) : p.cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x: X, y: Y }] });
    await T('touchStart', x, y); await T('touchMove', (x + ex) / 2, (y + ey) / 2); await T('touchMove', ex, ey); if (hold) await hold(); await T('touchEnd', ex, ey);
  };
  /** Joue une manche jusqu'au trou en réfléchissant comme un bot expert mais en tirant au doigt. */
  /** Pression simple à (u, v) dans la zone de départ, de 0 à 1. */
  p.zone = async (u, v) => { const [x, y] = await p.state(([u, v]) => { const G = __ppl.game, [a, b, w, h] = G.c.tee; return [a + w * u - G.c.start[0], b + h * v - G.c.start[1]]; }, [u, v]); await p.put(x, y); };
  /** Touche l'écran à (dx, dy) du point de départ du parcours, puis glisse éventuellement vers (tx, ty). */
  p.put = async (dx, dy, tx, ty, hold) => { const q = await p.state(() => { const G = __ppl.game; return { s: G.v.s, x: G.c.start[0] * G.v.s + G.v.ox, y: G.c.start[1] * G.v.s + G.v.oy }; }), at = (a, b) => [{ x: q.x + a * q.s, y: q.y + b * q.s }]; p.cdp ??= await ctx.newCDPSession(page); const T = (type, touchPoints) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints }); await T('touchStart', at(dx, dy)); if (tx !== undefined) for (let k = 1; k <= 6; k++) await T('touchMove', at(dx + ((tx - dx) * k) / 6, dy + ((ty - dy) * k) / 6)); if (hold) await hold(); await T('touchEnd', []); await sleep(60); };
  /** Pose la balle si elle ne l'est pas encore : elle n'apparaît qu'au toucher. */
  p.seat = async () => { const q = await p.state(() => { const G = __ppl.game; return G.waiting ? [G.c.start[0] * G.v.s + G.v.ox, G.c.start[1] * G.v.s + G.v.oy] : null; }); if (!q) return; if (o.desktop) await page.mouse.click(...q); else await page.touchscreen.tap(...q); await sleep(40); };
  p.playTurn = async (diff = 3) => {
    if (await p.state(() => __ppl.game.m && __ppl.game.canShoot() && __ppl.game.tick() >= 5)) await p.seat();
    const s = await p.state(() => { const G = __ppl.game; if (!G.m || !G.canShoot() || G.tick() < 5) return null; const b = G.m.balls[G.me]; return { c: G.m.courses[G.m.round], x: b.x, y: b.y, t: Math.floor(G.tick()), P: G.m.slots[G.me].P, others: G.field().map(([k, x, y]) => ({ k, x, y, P: G.m.slots[k].P, foe: G.m.slots[k].team !== G.m.slots[G.me].team })) }; }); if (!s) return false;
    const g = think({ c: course(s.c), x: s.x, y: s.y, from: s.t, P: s.P, cfg: { diff: 1, profile: 2, r: [950, 1160, 1425, 1780, 2100][diff] }, mods: 0, behind: false, others: s.others, target: course(s.c).target }, Math.random); let r; do r = g.next(); while (!r.done); await p.drag(r.value.shot.dx, r.value.shot.dy); return true;
  };
  /** Passe la présentation et attend que la partie commence. */
  p.ready = async () => { await p.page.waitForSelector('.intro #gob'); await page.locator('[data-a="pret"]').first()[o.desktop ? 'click' : 'tap']({ timeout: 4000 }).catch(async (e) => { if (await page.locator('.intro').count()) throw e; }); /* l'écran se ferme aussi tout seul */ await p.wait(() => __ppl.game.m?.phase === 'play' && __ppl.game.tick() > 10); };
  p.myTurn = async () => { await p.wait(() => (__ppl.game.canShoot() || __ppl.game.canPlace()) && __ppl.game.tick() > 5, null, 60000); await p.seat(); };
  /** Petit tir qui ne peut pas finir le parcours. */
  p.nudge = async () => { if (!(await p.state(() => __ppl.game.canShoot() || __ppl.game.canPlace()))) return false; if (!(await p.state(() => __ppl.game.canShoot() && __ppl.game.tick() > 5))) return false; await p.drag(30, -90); return true; };
  /** Attend son tour pendant que les autres font de petits tirs. */
  p.until = async (...o) => { for (let k = 0; k < 500; k++) { if (await p.state(() => __ppl.game.canShoot() || __ppl.game.canPlace())) return p.myTurn(); for (const q of o) await q.nudge(); await sleep(100); } throw new Error('jamais son tour'); };
  /** Équité, vérifiée sur chaque manche réellement jouée : personne n'est jugé avec moins de tirs que la première balle rentrée. */
  p.fair = async () => { const l = await p.state(() => __ppl.game.m.results.filter((r) => !r.tie && !(r.win < 0 && ['duo', 'trio'].includes(__ppl.game.m.mode))).map((r) => r.order.map((o) => [o.t !== null, o.shots]))); for (const r of l) { const inn = r.filter((o) => o[0]).map((o) => o[1]), min = Math.min(...inn); for (const [ok, n] of r) assert.ok(!inn.length || ok || n >= min, 'tirs égaux : ' + JSON.stringify(r)); } };
  /** Le tie-break n'existe qu'à une manche partout ; une manche nulle ne donne aucun point. */
  p.rules = async () => { const m = await p.state(() => { const m = __ppl.game.m; return { sem: m.sem, solo: m.mode === 'solo', left: m.slots.some((s) => s.left), wins: m.wins, r: m.results.map((r) => ({ win: r.win, tie: !!r.tie })) }; }); if (m.solo || m.left || m.sem === 'survie' || m.sem === 'precision') return; const n = m.wins.map((_, k) => m.r.filter((r) => !r.tie && r.win === k).length), top = Math.max(...n), ties = m.r.filter((r) => r.tie); assert.equal(ties.length > 0, n.filter((x) => x === top).length > 1, 'tie-break : ' + JSON.stringify(m)); assert.ok(ties.length <= 1 && m.r.length <= 3, 'trois manches au plus'); assert.equal(m.r.filter((r) => !r.tie).length, 2); };
  p.playMatch = async (max = 300000) => { const t = Date.now(); let n = 0; while (Date.now() - t < max) { if (await p.state(() => !!document.querySelector('.board h1') && __ppl.game.m?.phase === 'done')) { await p.fair(); await p.rules(); return n; } if (await p.playTurn()) n++; await sleep(120); } throw new Error(name + ' : match non terminé'); };
  return p;
}
/** À chaque taille d'écran, le terrain tient en entier et aucun élément d'affichage ne le recouvre ni n'en recouvre un autre. */
export async function tailles(p) {
  for (const [w, h] of [[320, 568], [375, 548], [390, 664], [430, 932], [844, 390], [820, 1180]]) {
    await p.page.setViewportSize({ width: w, height: h }); await sleep(150);
    const o = await p.state(() => { const G = __ppl.game, v = G.v, xs = G.c.outline.map((q) => q[0] * v.s + v.ox), ys = G.c.outline.map((q) => q[1] * v.s + v.oy), f = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }, top = document.querySelector('#hudtop').getBoundingClientRect(), r = [...document.querySelectorAll('#band, #board, #powers, .tools')].map((e) => e.getBoundingClientRect()).filter((q) => q.width), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      return { fits: f.left >= 0 && f.right <= innerWidth && f.top >= 0 && f.bottom <= innerHeight, over: [top, ...r].filter((q) => hit(q, f)).length, each: r.some((a, i) => r.some((b, k) => k > i && hit(a, b))), out: r.some((q) => q.left < 0 || q.right > innerWidth + 1), scroll: document.documentElement.scrollWidth > innerWidth }; });
    assert.deepEqual(o, { fits: true, over: 0, each: false, out: false, scroll: false }, `${w}x${h}`);
  }
}
