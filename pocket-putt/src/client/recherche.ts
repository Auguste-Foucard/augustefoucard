/**
 * Écrans de recherche, un par mode : quatre places pour le chacun pour soi, un vrai tableau pour le tournoi, deux équipes pour la Ligue et les modes à plusieurs.
 * Rien n'est inventé : une place ne se remplit qu'avec un joueur annoncé par le serveur, et un joueur virtuel porte toujours son repère.
 */
import { art } from './art.ts';
import { sfx } from './audio.ts';
import { emblem } from './emblem.ts';
import { TEAM } from './game.ts';
import { icon } from './icons.ts';
import { face } from './photo.ts';
import { qui } from './qui.ts';
import { framed } from './prestige.ts';
import { fit, titre } from './titre.ts';
import { LIG_PLAN } from '../shared/ligue.ts';
import { tierOf } from '../shared/progress.ts';

/** Ce qui se voit d'un joueur ; sans `uid`, c'est un joueur virtuel. */
export interface Fiche { uid?: string | null; name: string; avatar: string; ph?: number; pres?: number; title?: string; gr?: number; team?: number }
export interface Plan { /** chacun pour soi, tournoi, Ligue, équipes */ k: 'ffa' | 'tour' | 'lig' | 'eq'; nom: string; /** places du tableau, ou joueurs par équipe */ n: number; /** joueurs par place du tableau */ team: number; /** moi d'abord, puis mes amis déjà là */ moi: Fiche[][]; /** fin des inscriptions, en clair */ reste?: () => string }

const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!), nap = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
export const bot = (f: Fiche) => (f.uid ? '' : `<i class="vb" title="Joueur virtuel" aria-label="Joueur virtuel">${icon('bot')}</i>`), pts = (n: number) => n.toLocaleString('fr-FR');
/** Joueur en entier : portrait, pseudo, titre, emblème et points. */
const carte = (f: Fiche) => `<span class="fw">${framed(f.pres, face(f, '#fff'))}${bot(f)}</span>${qui(f)}${titre(f.title)}${f.gr === undefined ? '' : `<span class="pp">${emblem(tierOf(f.gr))}<span class="cr num">${pts(f.gr)}</span></span>`}`;
/** Ligne du tableau : portraits, pseudos et points. */
const ligne = (l: Fiche[], n: number) => `<span class="tqs">${l.map((f) => `<span class="tq">${face({ ...f, pres: undefined }, '#fff')}${bot(f)}</span>`).join('')}${l.length < n ? `<span class="tq"><span class="av">${icon('user')}</span></span>` : ''}</span><span class="nm">${l.map((f) => qui(f)).join('')}${n === 1 && l[0].gr !== undefined ? `<em class="num">${pts(l[0].gr)}</em>` : ''}</span>`;
const LIBRE = `<span class="rad"><span class="av">${icon('user')}</span></span>`, same = (a: Fiche[], b: Fiche[]) => a.some((x) => x.uid && b.some((y) => y.uid === x.uid));
/** Le tableau à élimination directe, des deux côtés du trophée. */
function traits(n: number): string {
  const side = n / 2, L = Math.log2(side), step = L > 2 ? 2.6 : 3.6; let d = '';
  for (let j = 0; j < L; j++) { const c = side / 2 ** j; for (let i = 0; i < c; i += 2) { const a = ((i + 0.5) / c) * 100, b = ((i + 1.5) / c) * 100, x = 34 + j * step; for (const f of [(v: number) => v, (v: number) => 100 - v]) d += `<path d="M${f(x)} ${a}H${f(x + step)}V${b}H${f(x)}"/>`; } }
  const x = 34 + L * step; return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${d}<path d="M${x} 50H${100 - x}"/></svg>`;
}

export class Recherche {
  p: Plan; root: HTMLElement | null = null; /** occupants de chaque place */ seats: (Fiche[] | null)[] = []; /** une fois la partie validée, la croix s'en va */ fixe = false;
  private tick = 0;
  constructor(p: Plan) { this.p = p; }
  private get places() { return this.p.k === 'tour' ? this.p.n : this.p.k === 'ffa' ? 4 : 2 * this.p.n; }
  /** Joueurs attendus en tout. */
  private get total() { return this.p.k === 'tour' ? this.p.n * this.p.team : this.p.k === 'lig' ? 8 : this.places; }
  private vide(i: number) { return `<div class="pl" data-i="${i}">${this.p.k === 'tour' ? '<span class="wt"><i></i><i></i><i></i></span>' : LIBRE}</div>`; }
  html(quit: string): string {
    const { k, n, nom } = this.p, l = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => this.vide(a + i)).join('');
    const body = k === 'ffa' ? `<div class="g4">${l(0, 4)}</div>` : k === 'tour' ? `<div class="arb n${n}${this.p.team > 1 ? ' d2' : ''}">${traits(n)}<div class="cp">${art('cup')}</div>${l(0, n)}</div><div class="ivs"></div>`
      : `<div class="eq foe"><h3>Adversaires</h3><div>${l(n, 2 * n)}</div></div><div class="vs">VS</div><div class="eq mine"><h3>Ton équipe</h3><div>${l(0, n)}</div></div>`;
    return `<div class="hunt h-${k} j${n}">${quit}<h1>${esc(nom)}</h1><div class="hif"><span id="qn" class="num"></span>${this.p.reste ? `<span class="clk">${art('clock')}<small>Inscriptions</small><b class="num"></b></span>` : ''}</div>${body}</div>`;
  }
  mount(root: HTMLElement) {
    this.root = root; this.seats = Array(this.places).fill(null); if (this.p.k === 'tour') this.seats.forEach((_, i) => this.pose(i, i));
    if (this.p.k === 'ffa' || this.p.k === 'tour') this.p.moi.forEach((c, i) => this.met(i, c, true)); else this.p.moi[0].forEach((f, i) => this.met(i, [f], true));
    this.compte(this.p.moi.flat().length);
    if (this.p.reste) { const go = () => { const e = this.root?.isConnected && this.root.querySelector('.clk b'); if (!e) return clearInterval(this.tick); e.textContent = this.p.reste!(); }; go(); this.tick = window.setInterval(go, 500); }
  }
  private el(i: number) { return this.root!.querySelector<HTMLElement>(`.pl[data-i="${i}"]`)!; }
  /** Place d'une case dans le tableau : moitié gauche, puis moitié droite. */
  private pose(i: number, at: number) { const s = this.p.n / 2, e = this.el(i), d = at >= s; e.style.transform = `translate(${d ? 'calc(100cqw - 100%)' : '0px'},calc(${(((at % s) + 0.5) / s) * 100}cqh - 50%))`; e.dataset.at = String(at); }
  private met(i: number, l: Fiche[], calme = false) { const e = this.el(i); this.seats[i] = l; e.innerHTML = this.p.k === 'tour' ? ligne(l, this.p.team) : carte(l[0]); e.classList.add('in'); e.classList.toggle('moi', !!this.p.moi[0][0].uid && l.some((f) => f.uid === this.p.moi[0][0].uid)); e.classList.toggle('calme', calme); fit(e); if (!calme) sfx('drop', 0.3); }
  private ote(i: number) { const e = this.el(i); this.seats[i] = null; e.className = 'pl'; e.outerHTML = this.vide(i); if (this.p.k === 'tour') this.pose(i, i); }
  private compte(n: number) { const e = this.root?.querySelector('#qn'); if (e) e.innerHTML = `<b>${n}</b>/${this.total} ${this.p.k === 'ffa' || this.p.k === 'eq' ? 'joueurs' : 'inscrits'}`; }
  private dit(t: string) { const e = this.root?.querySelector('.hif'); if (e) e.innerHTML = `<span class="dit">${esc(t)}</span>`; }
  private autres: Fiche[][] = [];
  /** Un ami invité vient d'entrer dans mon salon, ou d'en sortir. */
  amis(moi: Fiche[][]) { if (!this.root?.isConnected || this.fixe) return; const n = this.p.moi.flat().length; this.p.moi = moi; if (this.p.k === 'lig' || this.p.k === 'eq') { for (let i = 1; i < this.p.n; i++) { const f = moi[0][i], s = this.seats[i]; if (f && !(s && same(s, [f]))) this.met(i, [f]); else if (!f && s) this.ote(i); } } if (n !== moi.flat().length || this.p.k === 'tour') this.file(this.autres, this.autres.flat().length); }
  /** Amis connectés à inviter, sous le tableau. */
  inviter(h: string) { const e = this.root?.isConnected && !this.fixe && this.root.querySelector('.ivs'); if (e && e.innerHTML !== h) { const x = e.scrollLeft; e.innerHTML = h; e.scrollLeft = x; } }
  /** De vrais joueurs rejoignent ou quittent la recherche. En équipe, leur camp n'est connu qu'à la fin : seul le nombre change. */
  file(l: Fiche[][], n: number) {
    if (!this.root?.isConnected || this.fixe) return; this.autres = l; this.compte(Math.min(this.total, this.p.moi.flat().length + n)); if (this.p.k !== 'ffa' && this.p.k !== 'tour') return; const voulus = [...this.p.moi, ...l];
    this.seats.forEach((s, i) => { if (s && !voulus.some((c) => same(c, s))) this.ote(i); });
    for (const c of voulus) { const at = this.seats.findIndex((s) => s && same(s, c)); if (at >= 0) { if (this.seats[at]!.length !== c.length) this.met(at, c); continue; } const i = this.seats.indexOf(null); if (i >= 0) this.met(i, c); }
  }
  /** Remplit les places encore libres, une par une. */
  private async remplit(todo: [number, Fiche[]][], pas: number) { let n = this.seats.reduce((a, s) => a + (s?.length ?? 0), 0); for (const [i, c] of todo) { if (!this.root?.isConnected) return; n += c.length - (this.seats[i]?.length ?? 0); this.met(i, c); this.compte(this.p.k === 'lig' ? this.total : n); await nap(pas); } }
  /** La partie est formée : tous ses joueurs prennent place. Renvoie la durée, pour enchaîner sur la présentation. */
  partie(slots: Fiche[]): number {
    if (!this.root?.isConnected) return 0; const moi = this.p.moi[0][0].uid, me = slots.find((s) => s.uid === moi), todo: [number, Fiche[]][] = []; this.fixe = true;
    const range = (l: Fiche[], a: number, b: number) => { const q = l.filter((f) => { const i = this.seats.findIndex((s, k) => k >= a && k < b && s && same(s, [f])); return i < 0; }); for (let i = a; i < b; i++) if (!this.seats[i] || !l.some((f) => same(this.seats[i]!, [f]))) { const f = q.shift(); if (f) todo.push([i, [f]]); } };
    if (this.p.k === 'ffa') range(slots, 0, 4); else { range(slots.filter((s) => s.team === me?.team), 0, this.p.n); range(slots.filter((s) => s.team !== me?.team), this.p.n, 2 * this.p.n); }
    const pas = this.p.n > 2 && this.p.k === 'eq' ? 150 : 230; void this.remplit(todo, pas).then(() => { if (!this.root?.isConnected) return; this.compte(this.total); this.couleurs(slots); });
    return todo.length * pas + 750;
  }
  /** Chacun prend la couleur qu'il aura sur le terrain. */
  private couleurs(slots: Fiche[]) { this.seats.forEach((s, i) => { const f = s && slots.find((x) => (x.uid ? x.uid === s[0].uid : x.name === s[0].name)); if (f?.team !== undefined) this.el(i).style.setProperty('--c', TEAM[f.team % TEAM.length]); }); this.root!.classList.add('ok'); sfx('friend'); }
  /** Tournoi : les inscrits, le tirage au sort, puis le premier adversaire. */
  async tirage(t: { size: number; entries: { uids: string[]; l: Fiche[] }[]; stages: { a: number; b: number }[][] }): Promise<void> {
    if (!this.root?.isConnected) return; this.fixe = true; this.root.querySelector('.xq')?.remove(); this.root.querySelector('.ivs')!.classList.add('fin'); this.root.dataset.a = 'passe'; const ici = () => !!this.root?.isConnected;
    const de: number[] = [], pris = new Set<number>(), moi = this.p.moi[0][0].uid!; for (const [e, E] of t.entries.entries()) { const i = this.seats.findIndex((s, k) => !pris.has(k) && s && same(s, E.l)); if (i >= 0) { de[e] = i; pris.add(i); if (this.seats[i]!.length !== E.l.length) this.met(i, E.l, true); } }
    this.seats.forEach((s, i) => { if (s && !pris.has(i)) this.ote(i); });
    const libres = this.seats.flatMap((_, i) => (pris.has(i) ? [] : [i])), todo: [number, Fiche[]][] = []; t.entries.forEach((E, e) => { if (de[e] === undefined) { de[e] = libres.shift()!; todo.push([de[e], E.l]); } });
    await this.remplit(todo, t.size > 8 ? 75 : 130); if (!ici()) return; this.compte(this.total); await nap(350); if (!ici()) return;
    this.dit('Tirage au sort'); this.root.classList.add('tire'); const but = t.stages[0].flatMap((p) => [p.a, p.b]), ids = t.entries.map((_, e) => e);
    for (let k = 0; k < 2; k++) { const m = [...ids].sort(() => Math.random() - 0.5); m.forEach((e, at) => this.pose(de[e], at)); sfx('swap', 0.3, 0.5); await nap(330); if (!ici()) return; }
    but.forEach((e, at) => this.pose(de[e], at)); sfx('swap', 0.3, 0.5); await nap(420); if (!ici()) return; this.root.classList.remove('tire');
    const p = t.stages[0].find((q) => [q.a, q.b].some((e) => t.entries[e].uids.includes(moi))); if (!p) return; const a = t.entries[p.a].uids.includes(moi) ? p.a : p.b, b = a === p.a ? p.b : p.a;
    for (const e of [a, b]) this.el(de[e]).classList.add('duo'); this.root.classList.add('vu'); sfx('friend'); await nap(750); if (!ici()) return;
    this.dit(t.entries[b].l.length > 1 ? 'Vos premiers adversaires' : 'Ton premier adversaire'); const q = (e: number, c: string) => `<div class="eq ${c}"><div>${t.entries[e].l.map((f) => `<div class="pl in">${carte(f)}</div>`).join('')}</div></div>`;
    this.root.querySelector('.arb')!.outerHTML = `<div class="adv">${q(b, 'foe')}<div class="vs">VS</div>${q(a, 'mine')}</div>`; fit(this.root); await nap(2100);
  }
  /** Ligue : l'équipier, puis les deux adversaires de la première journée. */
  async journee(t: { entries: { uids: string[]; l: Fiche[] }[]; stages: { a: number; b: number }[][] }): Promise<void> {
    if (!this.root?.isConnected) return; this.fixe = true; this.root.querySelector('.xq')?.remove(); this.root.dataset.a = 'passe'; clearInterval(this.tick); const moi = this.p.moi[0][0].uid!, p = t.stages[0].find((q) => [q.a, q.b].some((e) => t.entries[e].uids.includes(moi))); if (!p) return;
    const a = t.entries[p.a].uids.includes(moi) ? p.a : p.b, b = a === p.a ? p.b : p.a, todo: [number, Fiche[]][] = []; const ami = t.entries[a].l.find((f) => f.uid !== moi)!; if (!this.seats[1] || !same(this.seats[1], [ami])) todo.push([1, [ami]]); t.entries[b].l.forEach((f, i) => todo.push([2 + i, [f]]));
    await this.remplit(todo, 330); if (!this.root?.isConnected) return; this.compte(8); this.couleurs([p.a, p.b].flatMap((e, team) => t.entries[e].l.map((f) => ({ ...f, team })))); this.dit(`Journée 1 sur ${LIG_PLAN.length}`); await nap(1900);
  }
}
