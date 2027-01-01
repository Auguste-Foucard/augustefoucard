/** Titres et statuts : la même présentation partout où un joueur apparaît. */
import { RARITIES } from '../shared/data.ts';
import { exploit } from '../shared/exploits.ts';
import { titleRar } from '../shared/titres.ts';
import { icon } from './icons.ts';
import { net } from './net.ts';
import { buzz, sfx } from './audio.ts';

const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const color = (r: number) => RARITIES[r].color;
/** Le titre d'un joueur, à la couleur de sa rareté. À partir de Légendaire, un reflet le traverse ; les deux derniers rangs brillent davantage. */
export const titre = (t: string | undefined, c = '') => { if (!t) return ''; const r = titleRar(t); return `<em class="tt r${r}${c ? ' ' + c : ''}" style="--c:${color(r)}"><i>${esc(t)}</i></em>`; };

/** Dernière connexion, en clair, d'après l'heure du serveur. */
export function lastSeen(on: number | undefined, now = net.now()): string {
  if (!on) return 'Hors ligne'; const min = Math.max(1, Math.floor((now - on) / 6e4)); if (min < 60) return `En ligne il y a ${min} min`;
  const a = new Date(now), b = new Date(on), d = Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime() - new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime()) / 864e5), h = Math.floor(min / 60);
  if (d < 1 || h < 6) return `En ligne il y a ${h} h`; if (d === 1) return 'En ligne hier'; if (d < 30) return `En ligne il y a ${d} jours`; const m = Math.floor(d / 30); return m < 12 ? `En ligne il y a ${m} mois` : 'En ligne il y a plus d’un an';
}
const LABEL: Record<string, string> = { free: 'Disponible', play: 'En partie', room: 'Dans un salon' };
export const statusText = (f: { st: string; on?: number; tr?: number }) => f.st === 'play' && f.tr ? (f.tr > 1 ? 'En Ligue' : 'En tournoi') : LABEL[f.st] ?? lastSeen(f.on);
/** Pastille et texte. `data-on` : le texte vieillit tout seul, sans rien redemander au serveur. */
export const status = (f: Record<string, any>) => `<small class="stx ${f.st}"><i class="st ${f.st}"></i><span${f.st === 'off' && f.on ? ` data-on="${f.on}"` : ''}>${statusText(f as { st: string; on?: number })}</span></small>`;
setInterval(() => { for (const e of document.querySelectorAll<HTMLElement>('[data-on]')) { const t = lastSeen(Number(e.dataset.on)); if (e.textContent !== t) e.textContent = t; } }, 5000);

/** Les noms longs rétrécissent pour tenir sur une ligne, sans jamais passer à la ligne ni déborder. */
export function fit(root: ParentNode) { for (const e of root.querySelectorAll<HTMLElement>('[data-fit]')) { e.style.fontSize = ''; if (!e.clientWidth) continue; let s = parseFloat(getComputedStyle(e).fontSize); while (e.scrollWidth > e.clientWidth && s > 12) e.style.fontSize = `${(s -= 1)}px`; } }

const calm = matchMedia('(prefers-reduced-motion:reduce)');
/** Titres jamais annoncés : révélés un par un, du plus commun au plus rare. `wear` équipe le titre, `end` est appelé une fois tout refermé. */
export function reveal(all: string[], wear: (t: string) => Promise<boolean>, end: () => void) {
  if (document.querySelector('#tfx')) return; const l = [...all].sort((a, b) => titleRar(a) - titleRar(b)).slice(-3), more = all.length - l.length, e = document.createElement('div'); e.id = 'tfx'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Nouveau titre'); document.body.append(e); let i = -1, open = false, timer = 0;
  const next = () => {
    if (++i >= l.length) { e.classList.add('bye'); setTimeout(() => { e.remove(); end(); }, 200); return; }
    const t = l[i], r = titleRar(t), last = i === l.length - 1; open = false; e.className = 'shut'; e.style.setProperty('--c', color(r));
    e.innerHTML = `<div class="rvl"><i class="ry"></i><small>${exploit(t) ? 'Exploit accompli' : l.length > 1 ? `Titre secret ${i + 1} sur ${l.length}` : 'Titre secret débloqué'}</small><div class="tk"><span class="bk">?</span><span class="fr">${titre(t, 'xl')}</span>${Array.from({ length: 14 + 5 * r }, (_, k) => { const a = k * 2.4, d = 96 + (k % 5) * 20 + 12 * r; return `<u style="--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d * 0.7)}px"></u>`; }).join('')}</div><b class="rr">${RARITIES[r].name}</b>${exploit(t) ? `<em class="ex">${esc(exploit(t)!.d)}</em>` : ''}<div class="row"><button class="btn big sun grow" data-w><span>Équiper</span></button><button class="btn big glass grow" data-n><span>${last ? 'Plus tard' : 'Suivant'}</span></button></div>${last && more > 0 ? `<p>${more > 1 ? `${more} autres titres t’attendent` : 'Un autre titre t’attend'} dans ta collection.</p>` : ''}</div>`;
    sfx('charge', Math.min(2, r) + 0.09); buzz(12); clearTimeout(timer); timer = window.setTimeout(show, calm.matches ? 0 : 900 + 130 * r);
  };
  const show = () => { if (open || !e.isConnected) return; clearTimeout(timer); open = true; e.classList.remove('shut'); e.classList.add('open', 'k' + titleRar(l[i])); sfx('loot' + Math.max(2, titleRar(l[i]))); buzz(25 + 10 * titleRar(l[i])); };
  e.addEventListener('click', async (q) => {
    q.stopPropagation(); const b = (q.target as HTMLElement).closest('button'); if (!open) return show(); if (!b) return;
    if (b.dataset.w !== undefined) { b.disabled = true; if (await wear(l[i])) { sfx('coin'); b.innerHTML = `<span>${icon('check')} Équipé</span>`; setTimeout(next, 650); } else b.disabled = false; } else next();
  });
  next();
}
export const closeReveal = () => document.querySelector('#tfx')?.remove();
