import { createRequire } from 'node:module';
import { think } from '../src/shared/ai.ts'; import { course } from '../src/shared/courses.ts';
export const { chromium, webkit, devices } = createRequire('/')('playwright');
export const URL0 = process.env.URL ?? 'http://localhost:8787/essai-local-0000/', CODE = process.env.CODE ?? 'TESTCLUB';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const log = (...a) => console.log(new Date().toISOString().slice(14, 19), ...a);
export const uniq = (p) => p + Math.random().toString(36).slice(2, 7);
export async function player(browser, name, o = {}) {
  const ctx = await browser.newContext(o.desktop ? { viewport: { width: 1280, height: 800 } } : { ...devices[o.device ?? 'iPhone 13'], defaultBrowserType: undefined, ...o.ctx }), page = await ctx.newPage(); const p = { ctx, page, name, errors: [] };
  page.on('pageerror', (e) => { p.errors.push(e.message); log(name, 'ERREUR', e.message, e.stack?.split('\n')[1]); }); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/AudioContext|ERR_|status of 4/.test(m.text())) { p.errors.push(m.text()); log(name, m.type(), m.text()); } });
  p.tap = async (sel, t = 8000) => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: t }); if (o.desktop) await l.click(); else await l.tap(); };
  p.a = (a, t) => p.tap(`[data-a="${a}"]`, t); p.state = (f, arg) => page.evaluate(f, arg); p.shot = (n) => page.screenshot({ path: `${process.env.SHOTS ?? '.'}/${n}.png` });
  p.wait = (f, arg, t = 20000) => page.waitForFunction(f, arg, { timeout: t });
  p.signup = async (hash = '') => { await page.goto(URL0 + hash); await page.fill('#access', CODE); await page.click('.btn.big'); await page.fill('#name', name); await page.fill('#pw', 'motdepasse'); await page.click('.btn.big'); await page.waitForSelector('.bigcode'); p.key = (await page.textContent('.bigcode')).replace(/-/g, ''); await page.click('.btn.big'); await p.wait(() => !!__ppl.S.me); };
  /** Vise vraiment avec le doigt (événements tactiles/pointeur sur le canvas). */
  p.drag = async (dx, dy, hold) => {
    const g = await p.state(() => { const G = __ppl.game, c = G.m.slots[G.me].P.capture; return { w: innerWidth, h: innerHeight, c }; }), max = Math.max(110, Math.min(215, g.w * 0.52, g.h * 0.34)), u = (Math.hypot(dx, dy) / 1000) ** (1 / (1.12 + (g.c - 330) / 700)), L = 12 + u * (max - 12), l = Math.hypot(dx, dy) || 1, x = g.w / 2, y = g.h / 2, ex = x - (dx / l) * L, ey = y - (dy / l) * L;
    if (!p.cdp && !o.desktop) p.cdp = await ctx.newCDPSession(page); const T = async (t, X, Y) => o.desktop ? (t === 'touchStart' ? (await page.mouse.move(X, Y), page.mouse.down()) : t === 'touchEnd' ? page.mouse.up() : page.mouse.move(X, Y)) : p.cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x: X, y: Y }] });
    await T('touchStart', x, y); await T('touchMove', (x + ex) / 2, (y + ey) / 2); await T('touchMove', ex, ey); if (hold) await hold(); await T('touchEnd', ex, ey);
  };
  /** Joue une manche jusqu'au trou en réfléchissant comme un bot expert mais en tirant au doigt. */
  p.playTurn = async (diff = 3) => {
    const s = await p.state(() => { const G = __ppl.game; if (!G.m || !G.canShoot() || G.tick() < 5) return null; const b = G.m.balls[G.me]; return { c: G.m.courses[G.m.round], x: b.x, y: b.y, t: Math.floor(G.tick()), P: G.m.slots[G.me].P, others: G.field().map(([k, x, y]) => ({ k, x, y, P: G.m.slots[k].P, foe: G.m.slots[k].team !== G.m.slots[G.me].team })) }; }); if (!s) return false;
    const g = think({ c: course(s.c), x: s.x, y: s.y, from: s.t, P: s.P, cfg: { diff: 1, profile: 2, r: [950, 1160, 1425, 1780, 2100][diff] }, mods: 0, behind: false, others: s.others, target: course(s.c).target }, Math.random); let r; do r = g.next(); while (!r.done); await p.drag(r.value.shot.dx, r.value.shot.dy); return true;
  };
  /** Passe la présentation et attend que la partie commence. */
  p.ready = async () => { await p.page.waitForSelector('.intro #gob .btn'); await p.a('pret'); await p.wait(() => __ppl.game.m?.phase === 'play' && __ppl.game.tick() > 10); };
  p.myTurn = () => p.wait(() => __ppl.game.canShoot() && __ppl.game.tick() > 5, null, 60000);
  p.playMatch = async (max = 240000) => { const t = Date.now(); let n = 0; while (Date.now() - t < max) { if (await p.state(() => !!document.querySelector('.board h1') && __ppl.game.m?.phase === 'done')) return n; if (await p.playTurn()) n++; await sleep(120); } throw new Error(name + ' : match non terminé'); };
  return p;
}
