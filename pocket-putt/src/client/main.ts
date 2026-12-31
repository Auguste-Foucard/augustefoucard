import { flamme } from './flamme.ts';
import { home, leaving } from './adresse.ts';
import { COURSES, course } from '../shared/courses.ts';
import { ELEMENT, BALLS, BALL, BALL_MAX, DIFFS, MAX_STAT, CARD_CAP, precious, UNIQUE, POWER_IDS, POWERS, RARITIES, STATS, STAT_INFO, TRAITS, statCost, params, passives, priceOf, THEMES, type Trait, statsOf, statVal, CAP, TRAIN_ELO, ballBonus, type PowerId, type Stat } from '../shared/data.ts';
import { fly, loot, receive as shower, roll } from './boutique.ts';
import { PACKS, SWAPS, euros, extra, type Trade } from '../shared/shop.ts';
import * as pr from '../shared/progress.ts';
import { api, net } from './net.ts';
import { cm, Game, hex, TEAM } from './game.ts';
import { avatar, icon } from './icons.ts';
import { drawBall, drawSpin, thumb } from './render.ts';
import { demo, DEMO, drawTrail, newPath } from './trails.ts';
import { drawFinish, idle, lasts } from './finish.ts';
import { drawBounce } from './rebonds.ts';
import './nouvelles.ts';
import { art, DEFS, world } from './art.ts';
import { emblem } from './emblem.ts';
import { CHEST_TINT, chestPic, closeChest, openChest, openLoot, showBall, type Item } from './chest.ts';
import { framed } from './prestige.ts';
import { closeCrop, face, pickPhoto, savePhoto } from './photo.ts';
import { Replay, type Show } from './replay.ts';
import { Tuto } from './tuto.ts';
import type { FilmCard } from '../shared/film.ts';
import { TEAM as TEAMS } from '../shared/match.ts';
import { onRoyal, ready } from './balls.ts';
import { openRoyal } from './cadeau.ts';
import { celebrate, snowfall, stopFx } from './fx.ts';
import { exploit } from '../shared/exploits.ts';
import { legalText } from './legal.ts';
import { closeReveal, fit, reveal, status, titre } from './titre.ts';
import { activeEvent, EVENTS, isEventAvatar, ownerOf, pastEvents, register, rewardLabel, type EventDef } from '../shared/events.ts';
import { NOTES, VERSION, type Note } from '../shared/news.ts';
import * as notif from './notif.ts';
import { LIG_PLAN, LIG_PRIZE, ligOpen, ligTable, ligTurn } from '../shared/ligue.ts';
import { closeChat, initChat, isOpen, layout as chatLayout, onDm, openChat, refresh as chatRefresh, reload as chatReload, unread } from './chat.ts';
import { closeTalk, endTalk, fresh, initTalk, isOpen as talkOpen, layout as talkLayout, onTalk, openTalk, quick, setHeads, setTalk, toggle } from './talk.ts';
import { buzz, finishSound, playing, prefs, savePrefs, setTrack, sfx, suspend, unlock } from './audio.ts';

type Any = Record<string, any>;
const $ = (s: string) => document.querySelector(s) as HTMLElement;
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const game = new Game();
const S: Any = { auth: null, authStep: 'signup', tab: 'play', me: null, fr: { list: [], asks: [], sent: [] }, room: null, queue: null, sheet: null, coll: 'balls', seek: null, /** retour de la page de paiement */ back: /[?&]achat=(ok|non)/.exec(location.search)?.[1] ?? '', join: /salon=([A-Z0-9]{4})/i.exec(location.hash)?.[1]?.toUpperCase() ?? '' };
const MODE: Any = { duel: 'Duel 1v1', duo: 'Duo 2v2', trio: 'Trio 3v3', ffa: 'Chacun pour soi', tour: 'Tournoi', solo: 'Entraînement libre' };
/** Classement : le nombre seul, toujours à côté de l'emblème. */
const elo = (n: number) => `<span class="cr num">${fmt(n)}</span>`;
/** Une balle dessinée ; les plus rares sont animées (voir le minuteur en bas de fichier). */
const ballCv = (id: string, n: number, own = true) => { const b = BALL.get(id)!, fx = own && b.rar >= 2 && !b.skin; return `<canvas data-ball="${id}" width="${n}" height="${n}"${fx ? ' class="fx"' : ''}></canvas>`; };
/** Carte d'atout ; `n` : cartes en réserve. */
const atout = (id: PowerId, c = '', tag = 'button', n?: number) => { const q = POWERS[id]; return `<${tag} class="atc a${q.rar} ${c}" ${tag === 'button' ? `data-a="atout:${id}"` : ''} style="--c:${RARITIES[q.rar].color}">${hex(id)}<b>${q.name}</b>${n === undefined ? '' : `<i class="num">${n}</i>`}</${tag}>`; };
const rarBadge = (rar: number) => `<span class="badge r${rar === UNIQUE ? ' uni' : ''}" style="--c:${RARITIES[rar].color}">${RARITIES[rar].name}</span>`;
/** Ce qu'apporte une balle : Force, Précision et son atout de terrain. */
/** Ce que donneraient mes statistiques avec cette balle, comparées à celles d'aujourd'hui. */
const against = (id: string, lv: number, p: pr.Profile, eq: boolean) => { const a = statsOf(p.up, p.ball, p.balls[p.ball]?.lvl ?? 1), z = statsOf(p.up, id, lv); return `<div class="stats vsb">${STATS.map((k) => { const d = z[k] - a[k]; return `<div>${icon(k)}<b>${eq ? 'Ta' : 'Avec elle,'} ${STAT_INFO[k].name}</b><span class="num">${z[k]}</span>${eq || !d ? '' : `<em class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</em>`}</div>`; }).join('')}</div>`; };
/** Ses atouts passifs à ce niveau : [fiche, pourcentage]. */
const TR = (id: string, lv: number) => Object.entries(passives(id, lv)).map(([t, v]) => [TRAITS[t as Trait], v] as const), pc = (v: number) => String(v).replace('.', ',') + ' %';
/** Fiche complète : ce que fait chaque atout, sa valeur d'aujourd'hui et celle du prochain niveau. */
const traitsHtml = (id: string, lv: number) => { const l = TR(id, lv); return l.length ? `<h3 class="cap">${l.length > 1 ? 'Ses atouts' : 'Son atout'}</h3><div class="trs">${l.map(([t, v]) => `<div><b>${t.name}<em class="num">+${pc(v)}</em></b><span>${t.of}</span><small>${t.desc}</small></div>`).join('')}</div>` : ''; };
const nextHtml = (id: string, lv: number) => { const a = ballBonus(id, lv), z = ballBonus(id, lv + 1), n = TR(id, lv + 1), row = (k: string, x: string, y: string) => `<div><b>${k}</b><span class="num">${x}</span><i>›</i><em class="num">${x === y ? 'au maximum' : y}</em></div>`; return `<div class="nxt">${STATS.filter((k) => z[k]).map((k) => row(STAT_INFO[k].name, `+${a[k] ?? 0}`, `+${z[k]}`)).join('')}${TR(id, lv).map(([t, v], i) => row(t.name, `+${pc(v)}`, `+${pc(n[i][1])}`)).join('')}</div>`; };
const gives = (id: string, lv: number) => { return `<div class="stats">${Object.entries(ballBonus(id, lv)).map(([k, v]) => `<div>${icon(k)}<b>${STAT_INFO[k as Stat].name}</b><em>+${v}</em></div>`).join('')}${TR(id, lv).map(([t, v]) => `<div class="atp">${icon('res')}<b>${t.name}</b><em>+${pc(v)}</em></div>`).join('')}</div>`; };
/** Force ou Précision, avec sa jauge. */
const gaugeOf = (k: Stat, v: number, x = '') => `<div class="sk">${icon(k)}<div><b>${STAT_INFO[k].name}</b><span><i class="${k}" style="width:${Math.min(100, (100 * v) / CAP[k])}%"></i></span></div><em>${v}${x}</em></div>`;
const self = () => ({ uid: S.me.id, avatar: S.me.p.avatar, ph: S.me.p.photo, pres: S.me.p.pres });
const fmt = (n: number) => n.toLocaleString('fr-FR'), sec = (n: number | null) => (n == null ? '–' : n.toFixed(2).replace('.', ',') + ' s'), pl = (n: number, a: string, b = a + 's') => `${n} ${n > 1 ? b : a}`;
const left = (ms: number) => { const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24; return d ? `${d} j ${h} h` : h ? `${h} h ${m % 60} min` : `${m} min`; };
const thumbs = new Map<string, HTMLCanvasElement>();
const th = (id: string) => { let t = thumbs.get(id); if (!t) { t = thumb(course(id), 76); thumbs.set(id, t); } return t; };

/** Dates et contenus d'événements envoyés par le serveur. */
function applyEvents(l: Any[]) { for (const x of l ?? []) { const d = x.def ?? EVENTS.get(x.id); if (d) register({ ...d, start: x.start, end: x.end }); } }
export function toast(msg: string, bad = false, html = '', ms = 15000) { const e = document.createElement('div'); e.className = 'toast' + (bad ? ' bad' : ''); e.innerHTML = html || esc(msg); if (!html) document.querySelectorAll('.toast.txt').forEach((q) => q.remove()); e.classList.toggle('txt', !html); $('#toasts').append(e); if (!html || ms === 15000) sfx(bad ? 'error' : 'open'); setTimeout(() => e.remove(), html ? ms : 3400); }
async function ask(t: string, m: Any = {}): Promise<Any | null> { const r = await net.ask(t, m); if (r.error) { toast(r.error, true); return null; } return r; }

// ================================================================ écrans
const ev = () => activeEvent(net.now()), fest = () => !!ev() && prefs.fest;
const cd = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), p = (n: number) => String(n).padStart(2, '0'); return d ? `${d} j ${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };
/** Compte à rebours en minutes et secondes. */
const ms = (l: number) => { const s = Math.max(0, Math.ceil(l / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, short = (end: number) => `<span class="num" data-cd="${end}" data-ms>${ms(end - net.now())}</span>`;
const cdown = (end: number, short = false) => `<span class="num" data-cd="${end}"${short ? ' data-short' : ''}>${short ? left(end - net.now()) : cd(end - net.now())}</span>`;
const btn = (a: string, label: string, c = '', ic = '') => `<button class="btn ${c}" data-a="${a}">${ic ? icon(ic) : ''}<span>${label}</span></button>`;
/** Niveau des adversaires, réglable à l'entraînement seulement : le mien, ou un classement précis. */
const levels = (a: string, cur: number) => `<div class="seg gr">${[-1, ...TRAIN_ELO.keys()].map((v) => { const r = v < 0 ? S.me.rank.rating : TRAIN_ELO[v]; return `<button data-a="${a}:${v}" class="${v === cur ? 'on' : ''}">${emb(r)}${v < 0 ? 'Mon niveau' : fmt(r)}</button>`; }).join('')}</div>`;
const seg = (a: string, opts: [string | number | boolean, string][], cur: unknown, dis = false) => `<div class="seg">${opts.map(([v, l]) => `<button data-a="${a}:${v}" class="${String(v) === String(cur) ? 'on' : ''}" ${dis ? 'disabled' : ''}>${l}</button>`).join('')}</div>`;
const field = (id: string, label: string, type = 'text', o = '') => `<label class="lab" for="${id}">${label}</label><input id="${id}" type="${type}" autocapitalize="off" autocorrect="off" spellcheck="false" ${o}>`;
const pct = (w: number, l: number) => (w + l ? Math.round((100 * w) / (w + l)) + ' %' : '–');
const dec = (n: number, d = 1) => n.toFixed(d).replace('.', ',');
const gainsHtml = (g: pr.Gains) => `<div class="gain">${g.ev ? `<span>${art('sapin')}+${g.ev}</span>` : ''}${g.xp ? `<span>${art('spark')}+${g.xp}</span>` : ''}${g.coins ? `<span>${art('coin')}+${fmt(g.coins)}</span>` : ''}${g.gems ? `<span>${art('gem')}+${g.gems}</span>` : ''}${g.chests.map((c) => `<span class="gc">${chestPic(c)}${pr.CHESTS[c].name}</span>`).join('')}</div>${g.levels.length ? `<p class="lvup">Niveau ${g.levels.at(-1)} !</p>` : ''}${[...g.ach.map((a) => 'Réussi : ' + a), ...g.unlocks.map((u) => 'Débloqué : ' + u)].map((x) => `<p class="unl">${esc(x)}</p>`).join('')}`;
const emb = (rating: number, c = '') => emblem(pr.tierOf(rating), c);
declare const __IMG__: { crest: string };
const logo = () => `<h1 class="logo"><img src="${__IMG__.crest}" alt="" width="472" height="460"><i>Pocket</i><b>Putt League</b></h1>`;
const title = (n: string, t: string, right = '') => `<header class="ttl">${art(n)}<h2>${t}</h2>${right}</header>`;
/** Statuts d'ami : couleur, forme et texte, pour rester lisibles sans distinguer les couleurs. */
const online = () => S.fr.list.filter((f: Any) => f.st !== 'off');

function auth(): string {
  const st = S.authStep, box = (h: string) => `<div class="shell"><div class="scroll gate">${logo()}<form class="pane" data-f="${st}">${h}</form></div></div>`;
  if (S.auth === null) return `<div class="shell load">${logo()}<div class="roll"><i></i></div></div>`;
  if (S.back && S.auth === false) return box(`<h2>${S.back === 'ok' ? 'Merci !' : 'Paiement annulé'}</h2><p>${S.back === 'ok' ? 'Tes diamants t’attendent dans le jeu. Ferme cette page pour y revenir.' : 'Rien n’a été débité. Ferme cette page pour revenir au jeu.'}</p>`);
  if (st === 'key') return box(`<h2>Garde cette clé</h2><p>Elle te redonne accès à ton compte si tu oublies ton mot de passe. Fais une capture d’écran.</p><div class="bigcode sel" style="font-size:25px">${((S.rec ?? "").match(/.{4}/g) ?? []).join('-')}</div><button class="btn big sun"><span>C’est noté</span></button>`);
  if (st === 'login') return box(`<h2>Te revoilà !</h2>${field('name', 'Pseudo', 'text', 'autocomplete="username"')}${field('pw', 'Mot de passe', 'password', 'autocomplete="current-password"')}<button class="btn big sun"><span>Se connecter</span></button><p class="row" style="justify-content:space-between"><button type="button" class="lnk" data-a="step:recover">Mot de passe oublié</button><button type="button" class="lnk" data-a="step:signup">Créer un compte</button></p>`);
  if (st === 'recover') return box(`<h2>Nouveau mot de passe</h2>${field('name', 'Pseudo')}${field('rec', 'Clé de secours')}${field('pw', 'Nouveau mot de passe', 'password', 'autocomplete="new-password"')}<button class="btn big sun"><span>Changer</span></button><p class="c"><button type="button" class="lnk" data-a="step:login">Retour</button></p>`);
  return box(`<h2>Crée ton joueur</h2>${S.join ? `<p>On t’attend dans le salon ${esc(S.join)}.</p>` : ''}${field('name', 'Pseudo', 'text', 'maxlength="14" autocomplete="username"')}${field('pw', 'Mot de passe (6 caractères ou plus)', 'password', 'autocomplete="new-password"')}<button class="btn big sun"><span>Commencer</span></button><p class="c"><button type="button" class="lnk" data-a="step:login">J’ai déjà un compte</button></p>`);
}
const purseText = (n: number) => (n >= 1e5 ? Math.floor(n / 1000) + ' k' : fmt(n));
function shell(body: string): string {
  const me = S.me, p: pr.Profile = me.p, l = pr.levelOf(p.xp), on = online().length, home = S.tab === 'play';
  const purse = (k: 'coins' | 'gems', q: number, i: string, name: string) => { const n = S.hold?.[k] ?? q; return `<div class="purse num" data-r="${k}" aria-label="${fmt(n)} ${name}"><button class="more2" data-a="boutique:${k}" aria-label="Boutique : ${name}">+</button><span>${purseText(n)}</span>${art(i)}</div>`; };
  const tabs = [['tab:coll', 'Balles', 'wbag', p.chests.length], ['tab:friends', 'Amis', 'wfriends', S.fr.asks.length + unread()], ['tab:comp', 'Classement', 'wpodium', 0], ['settings', 'Réglages', 'wgear', 0]] as const;
  return `<div class="shell ${home ? '' : 'sub'}"><div class="top">${home ? `<div class="wal"><button class="lvl" data-a="tab:profile" aria-label="Niveau ${l.lvl}">${art('wstar')}<span><b>${l.lvl}</b><span class="xp"><i style="width:${(100 * l.into) / l.need}%"></i></span></span></button>` : `<button class="back" data-a="tab:play" aria-label="Accueil">${icon('back')}</button><button class="pic" data-a="tab:profile" aria-label="Profil">${framed(p.pres, face(self()))}<span class="lv">${l.lvl}</span></button><div class="wal">`}${purse('coins', p.coins, 'coin', 'pièces')}${purse('gems', p.gems, 'gem', 'diamants')}</div></div>
  ${home ? body : `<div class="scroll" id="sc">${body}</div>`}<nav>${tabs.map(([a, n, i, d]) => `<button data-a="${a}" class="${a === 'tab:' + S.tab ? 'on' : ''}"><i>${art(i)}${d ? `<span class="dot">${d}</span>` : ''}</i><small>${n}${a === 'tab:friends' && on ? `<span class="live y" aria-label="${pl(on, 'ami connecté', 'amis connectés')}">${on}</span>` : ''}</small></button>`).join('')}</nav></div>`;
}
/** Vrais joueurs connectés en ce moment, comptés par le serveur. Rien ne s'affiche tant qu'il n'a pas répondu. */
const crowd = () => `<p class="onl" id="onl" ${net.up && net.crowd ? '' : 'hidden'}><i></i><span>${pl(net.crowd, 'joueur')} en ligne</span></p>`;
function play(): string {
  const p: pr.Profile = S.me.p, claim = [...p.missions.d, ...p.missions.w].filter((m) => !m.got && m.n >= pr.MISSIONS[m.id]?.goal).length, e = ev(), on = online(), f = on[0];
  const mode = (a: string, i: string, t: string) => `<button class="disc" data-a="${a}"><span>${art(i)}</span><b>${t}</b></button>`;
  const rating = S.me.rank.rating, v = statsOf(p.up, p.ball, p.balls[p.ball]?.lvl ?? 1), shown = p.skin || p.ball, poor = STATS.every((k) => p.up[k] >= MAX_STAT || p.coins < statCost(p.up[k]));
  const card = (a: string, i: string, t: string, x = '') => `<button class="poster" data-a="${a}">${art(i)}<b>${t}</b>${x}</button>`;
  return `<div class="home"><div class="dash">
    <div class="pan me"><button data-a="tab:profile" aria-label="Profil"><b>${esc(S.me.name)}</b><span class="own" data-a="photo" role="button" aria-label="Changer ta photo">${framed(p.pres, face(self()))}<u>${icon('plus', 's')}</u></span><em class="num">${emb(rating)}${elo(rating)}</em></button><button class="ft" data-a="${f ? 'friend:' + f.uid : 'tab:friends'}">${f ? `${face(f)}<span>${esc(f.name)}</span><i class="st ${f.st}"></i>` : `<span>${S.fr.list.length ? 'Amis hors ligne' : 'Ajouter un ami'}</span>`}</button></div>
    <div class="pan ball"><button data-a="ball:${shown}" aria-label="Ta balle : ${BALL.get(shown)!.name}"><small>${BALL.get(shown)!.name}</small>${ballCv(shown, 160).replace('<canvas', '<canvas data-spin')}</button><button class="ft up" data-a="tab:coll"><span>Changer</span></button></div>
    <div class="pan force"><button data-a="goto:stats" aria-label="Force et Précision">${gaugeOf('pow', v.pow)}${gaugeOf('pre', v.pre)}</button><button class="ft ${poor ? '' : 'go'}" data-a="goto:stats"><span>Améliorer</span></button></div></div>
  <div class="brand">${logo()}${crowd()}${S.me.loginReady ? `<button class="stk gl" data-a="login">${art('gift')}<b>Cadeau</b></button>` : ''}${e ? `<button class="stk ge" data-a="event">${art('sapin')}<b>Noël</b><small>${cdown(e.end, true)}</small></button>` : ''}</div>
  <div class="modes">${mode('team', 'wduo', '2v2')}${mode('team:trio', 'wtrio', '3v3')}${mode('modes', 'ffa', 'Autres modes')}</div>
  ${S.me.rank.streak > 1 ? `<div class="sf">${flamme(S.me.rank.streak)}</div>` : ''}<button class="gobtn gt g${pr.tierOf(rating)}" data-a="jouer"><i>${emb(rating)}<b class="num">${fmt(rating)}</b></i><span>Jouer</span></button>
  <div class="low">${card('daily', 'day', 'Défi du jour')}${card('sheet:train', 'target', 'Entraînement')}${card('missions', 'task', 'Missions', claim ? `<span class="dot">${claim}</span>` : '')}</div></div>`;
}
/** Action la plus utile selon le statut de l'ami. */
function quickBtn(f: Any): string { return f.st === 'free' ? btn(`playwith:${f.uid}:duo`, 'Jouer', 'sm sun') : f.st === 'room' && f.code ? btn('accept:' + f.code, 'Rejoindre', 'sm blue') : f.live ? btn('watch:' + f.uid, 'Observer', 'sm blue', 'eye') : ''; }
// ---------------------------------------------------------------- boutique
const priced = (img: number, n: number, i: string, bonus: number, a: string, price: string, poor = false) => `<button class="offre ${poor ? 'court' : ''}" data-a="${a}">${bonus > 0 ? `<em>+${bonus} %</em>` : ''}${loot(img)}<b class="num">${art(i)}${fmt(n)}</b><span class="prix num">${price}</span></button>`;
function shopHtml(): string {
  const p: pr.Profile = S.me.p, st = S.shop ?? {}, gems = st.on && S.stall !== 'coins';
  return `${title('gem', 'Boutique', `<button class="btn sm glass" data-a="trades"><span>Historique</span></button>`)}${st.on ? seg('stall', [['gems', 'Diamants'], ['coins', 'Pièces']], gems ? 'gems' : 'coins') : ''}
  ${gems ? `<div class="offres g">${PACKS.map((o, i) => priced(6 + i, o.gems, 'gem', extra(o.gems, o.cents, PACKS[0].gems, PACKS[0].cents), 'pack:' + o.id, euros(o.cents))).join('')}</div><p class="mute c">${st.test ? 'Mode essai : aucun vrai paiement. ' : ''}Paiement sur la page sécurisée de Stripe. Si tu es mineur, demande d’abord l’accord d’un parent.</p><p class="c"><button class="lnk" data-a="legal">Conditions de vente</button></p>`
  : `<div class="offres">${SWAPS.map((o, i) => priced(i, o.coins, 'coin', extra(o.coins, o.gems, SWAPS[0].coins, SWAPS[0].gems), 'swap:' + i, art('gem') + fmt(o.gems), p.gems < o.gems)).join('')}</div>`}`;
}
const swapHtml = (i: number) => { const o = SWAPS[i], p: pr.Profile = S.me.p, r = (ic: string, a: number, b: number) => `<div class="row num"><span>${art(ic)}${fmt(a)}</span><i>${icon('back')}</i><b>${fmt(b)}</b></div>`; return `<div class="achat">${loot(i)}<h2>${fmt(o.coins)} pièces</h2><p>contre ${fmt(o.gems)} diamants</p><div class="bilan">${r('gem', p.gems, p.gems - o.gems)}${r('coin', p.coins, p.coins + o.coins)}</div><div class="row">${btn('close', 'Annuler', 'glass grow')}${btn('doswap:' + i, 'Échanger', 'sun grow')}</div><p class="mute">Un échange ne peut pas être annulé.</p></div>`; };
const packHtml = (s: Any) => { const i = PACKS.findIndex((x) => x.id === s.id), o = PACKS[i]; return `<div class="achat">${loot(6 + i)}<h2>${fmt(o.gems)} diamants</h2><button class="case ${s.ok ? 'on' : ''}" role="checkbox" aria-checked="${!!s.ok}" data-a="accord"><i>${s.ok ? icon('check') : ''}</i><span>Je veux mes diamants tout de suite, sans délai de rétractation</span></button><button class="btn big sun" data-a="payer" ${s.busy ? 'disabled' : ''}><span>${s.busy ? 'Ouverture…' : 'Payer ' + euros(o.cents)}</span></button><p class="mute">Paiement sécurisé. <button class="lnk" data-a="legal">Conditions de vente</button></p></div>`; };
const tradesHtml = (l: Trade[]) => `${title('clock', 'Historique')}${l.length ? `<div class="trades">${l.map((t) => `<div><span><b>${{ buy: 'Achat', swap: 'Échange', back: 'Remboursement', again: 'Diamants rendus' }[t.k]}</b><small>${new Date(t.ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}, ${new Date(t.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}${t.cents ? `, ${euros(t.cents)}` : ''}</small></span><span class="num">${art('gem')}${t.gems > 0 ? '+' : '−'}${fmt(Math.abs(t.gems))}</span>${t.coins ? `<span class="num">${art('coin')}+${fmt(t.coins)}</span>` : ''}</div>`).join('')}</div>` : '<p class="c">Aucun achat ni échange pour l’instant.</p>'}`;
/** Valeurs affichées dans les compteurs pendant une animation, indépendamment du solde réel. */
const holdAt = (k: 'coins' | 'gems', n: number) => { if (S.hold) S.hold[k] = n; const e = document.querySelector(`.purse[data-r="${k}"]>span`); if (e) e.textContent = purseText(n); };
async function openShop() { const r = await net.shop('shop'); if (!r.error) { const was = JSON.stringify(S.shop); S.shop = r; if (S.tab === 'shop' && was !== JSON.stringify(r)) render(); } return r; }
/** Arrivée des diamants achetés : montrée une seule fois, au menu, jamais pendant une partie. */
function tellBought() {
  const b: { id: string; gems: number } | undefined = S.me?.bought?.[0]; if (!b || game.m || S.seek || S.queue || S.opening || S.room || S.hold || document.hidden || $('#unbox') || $('#tfx') || $('#cad') || $('#roy') || $('#recu') || document.body.classList.contains('dming')) return;
  S.opening = true; S.sheet = null; S.hold = { gems: S.me.p.gems - b.gems }; render(true); const from = S.me.p.gems - b.gems, i = Math.max(0, PACKS.findIndex((x) => x.gems === b.gems));
  void shower(b.gems, 6 + i, fmt).then(async () => { void net.ask('thanks', { of: b.id }); S.me.bought = S.me.bought.slice(1); await fly('gems', innerWidth / 2, innerHeight * 0.42, 26, (u) => holdAt('gems', Math.round(from + b.gems * u))); S.hold = null; S.opening = false; render(true); });
}
/** Retour de la page de paiement : le serveur relit la commande chez Stripe si la confirmation tarde. */
async function comeBack() {
  const b = S.back; S.back = ''; history.replaceState(null, '', location.pathname + location.hash); if (b === 'non') { toast('Paiement annulé. Rien n’a été débité.'); return; }
  for (let k = 0; k < 12; k++) { if (S.me?.bought || $('#recu')) return; const r = await openShop(); if (!r.error && !r.wait) return; if (k === 1) toast('Paiement reçu. Tes diamants arrivent…'); await new Promise((f) => setTimeout(f, 3500)); }
  toast('Ton paiement est en cours de confirmation. Tes diamants arriveront tout seuls.');
}
function sheetHtml(): string {
  const s = S.sheet; if (!s) return ''; let h = '', cls = '';
  if (s.k === 'mode') {
    const train = s.mode === 'train', e = ev(), xm = s.pool === 'event', solo = s.tm === 'solo';
    h = s.mode === 'lig' ? `${title('podium', 'Ligue 2v2')}<p class="c mute">Quatre équipes de deux, chacune rencontre les trois autres. La victoire vaut 3 points, une défaite au tie-break 1 point. Chaque match compte pour ton classement.</p>${ligPrizes()}<p class="c">Fermeture dans <b>${short(ligTurn(net.now()))}</b></p>${btn('go', 'Jouer', 'big sun')}<p class="c mute">Un équipier virtuel joue avec toi.</p><p class="c"><button class="lnk" data-a="mkroom">Inviter un ami dans ton équipe</button></p>` : train ? `${title('target', 'Entraînement')}<p class="c mute">Sans effet sur ton classement, ni récompenses.</p>${seg('so:tm', [['solo', 'Seul'], ['duel', '1v1'], ['duo', '2v2'], ['ffa', 'À quatre']], s.tm)}${solo ? '' : `<p class="lab">Niveau des adversaires</p>${levels('so:lvl', s.lvl)}`}<p class="lab">Parcours</p>${strip(s.course, 'so:course', true, false)}${btn('go', 'S’entraîner', 'big sun')}`
      : `${title(xm ? 'sapin' : 'cup', xm ? e?.tour ?? 'Tournoi' : 'Tournoi')}<p class="c mute">Tirage au sort parmi les joueurs virtuels, du débutant au champion.</p>${seg('so:fmt', [['8', '8 joueurs'], ['16', '16 joueurs'], ['t', '8 équipes']], s.fmt)}${btn('go', 'Lancer le tournoi', 'big sun')}<p class="c"><button class="lnk" data-a="mkroom">L’organiser avec des amis</button></p>${xm ? '' : `<p class="c mute">La Ligue 2v2 ouvre dans <b>${short(ligTurn(net.now()))}</b></p>`}`;
  } else if (s.k === 'modes') { const lg = ligOpen(net.now()), li = (a: string, i: string, t: string, d: string) => `<button class="li md" data-a="${a}">${art(i)}<div class="grow"><b>${t}</b><small>${d}</small></div></button>`; h = `${title('ffa', 'Autres modes')}${li('quick:ffa', 'ffa', 'Chacun pour soi', 'Les deux premiers prennent des points aux deux derniers, et peuvent gagner un coffre.')}${li('sheet:tour', 'cup', 'Tournoi', '8 ou 16 joueurs, élimination directe.')}${li(lg ? 'sheet:lig' : 'sheet:tour', 'podium', 'Ligue 2v2', lg ? `Ouverte encore ${short(ligTurn(net.now()))}.` : `Ouvre dans ${short(ligTurn(net.now()))}.`).replace('class="li md"', lg ? 'class="li md"' : 'class="li md" disabled')}`;
  } else if (s.k === 'amis') h = `${title('friends', 'Partie privée')}<p class="c mute">Une partie privée, sans effet sur ton classement.</p><div class="grid2">${([['create:duel', 'duel', '1 contre 1'], ['create:duo', 'duo', '2 contre 2'], ['create:trio', 'trio', '3 contre 3'], ['create:ffa', 'ffa', 'À quatre'], ['create:tour', 'cup', 'Tournoi']] as const).map(([a, i, t]) => `<button class="tile" data-a="${a}">${art(i)}<b>${t}</b></button>`).join('')}</div><form data-f="join" class="add">${field('jc', 'On t’a donné un code ?', 'text', 'class="code" maxlength="4" autocomplete="off"')}<button class="btn big blue"><span>Rejoindre</span></button></form>`;
  else if (s.k === 'missions') { const p: pr.Profile = S.me.p, mis = (m: pr.MissionState) => { const d = pr.MISSIONS[m.id], ok = m.n >= d.goal; return `<div class="li ${m.got ? 'done' : ''}"><div class="grow"><b>${d.name}</b><div class="row"><div class="bar"><i style="width:${(100 * m.n) / d.goal}%"></i></div><span class="num">${m.n}/${d.goal}</span></div></div>${m.got ? icon('check') : ok ? btn('mission:' + m.id, 'Prendre', 'sm sun') : `<span class="prize num">${art('coin')}${d.coins}</span>`}</div>`; }; const all = [...p.missions.d, ...p.missions.w].filter((m) => !m.got && m.n >= pr.MISSIONS[m.id]?.goal).length; h = `${title('task', 'Missions')}${all > 1 ? btn('missionsall', `Tout récupérer (${all})`, 'big sun w', 'gift') : ''}${seg('mt', [['d', 'Du jour'], ['w', 'De la semaine']], s.t ?? 'd')}${(s.t === 'w' ? p.missions.w : p.missions.d).map(mis).join('')}`; }
  else if (s.k === 'daily') { const d = s.d, c = course(d.course); h = `${title('day', 'Défi du jour')}<div class="row" style="align-items:flex-start;gap:16px"><div data-thumb="${d.course}" class="dth"></div><div class="grow"><h3>${esc(c.name)}</h3><p class="mute">Fin dans ${cdown(d.end)}</p><p>Temps, plus 2 s par tir et 3 s par pénalité. Le plus bas gagne.</p><p><b>${pl(d.tries, 'essai restant', 'essais restants')}</b><br>Ton record : <b>${d.best === null ? 'aucun' : sec(d.best)}</b></p></div></div><button class="btn big sun" data-a="dailygo" ${d.tries > 0 ? '' : 'disabled'}><span>Jouer</span></button><div class="ranks">${d.top.length ? d.top.map((r: Any, i: number) => rankRow(i, r, sec(r.score), `${sec(r.time)}, ${pl(r.shots, 'tir')}${r.pen ? ', ' + pl(r.pen, 'pénalité') : ''}`)).join('') : '<p class="mute c">Personne n’a encore joué aujourd’hui. Ouvre le bal !</p>'}</div>`; }
  else if (s.k === 'ball') {
    const b = BALL.get(s.id)!, cost = priceOf(s.id), p: pr.Profile = S.me.p, o = p.balls[s.id], r = RARITIES[b.rar], lv = o?.lvl ?? 1, eq = b.skin ? p.skin === b.id : p.ball === b.id && !p.skin, nx = !!o && !b.skin && lv < BALL_MAX, can = nx && p.shards >= r.up[lv] && p.coins >= r.coins[lv];
    h = `<div class="show" style="--c:${r.color}">${ballCv(b.id, 420)}<h2>${b.name}</h2>${b.skin ? `<span class="badge" style="--c:#c23a4b">Édition Noël</span>` : rarBadge(b.rar)}${ELEMENT[b.id] ? `<p class="mute">Collection ${({ nuit: 'des Ténèbres', glace: 'de Glace', feu: 'de Feu' })[ELEMENT[b.id]]}</p>` : ''}${o && !b.skin ? `<p class="mute">Niveau ${lv} sur ${BALL_MAX}</p>` : ''}<p>${b.desc}</p></div><div class="tdm"><canvas class="tdemo" data-trail="${b.id}" width="660" height="300" role="img" aria-label="La balle roule, tape un mur et tombe dans le trou, avec ses effets"></canvas><button class="btn sm glass" data-a="redemo">${PLAY}<span>Revoir</span></button></div>${b.skin ? `<p class="mute c">Apparence seulement : elle garde les bonus de ${BALL.get(p.ball)!.name}.</p>` : against(b.id, lv, p, eq)}${b.skin ? '' : traitsHtml(b.id, lv)}
    ${eq ? '<button class="btn glass big" disabled><span>Équipée</span></button>' : o ? btn('equip:ball:' + b.id, 'Équiper', 'big sun') : b.skin ? '<p class="mute c">À gagner pendant le Christmas Golf Festival.</p>' : `<button class="btn big sun" data-a="buy:ball:${b.id}" ${p.gems >= cost ? '' : 'disabled'}><span>Débloquer</span>${art('gem')}<span class="num">${fmt(cost)}</span></button><p class="mute c">${p.gems >= cost ? '' : `Il te manque ${pl(cost - p.gems, 'diamant')}. `}${chances(p, b.id)}</p>`}
    ${nx ? `<div class="pane2 c"><b>Niveau ${lv} › ${lv + 1}</b>${nextHtml(b.id, lv)}<div class="price num"><span class="${p.shards >= r.up[lv] ? '' : 'no'}">${art('shard')}${fmt(p.shards)}/${r.up[lv]}</span><span class="${p.coins >= r.coins[lv] ? '' : 'no'}">${art('coin')}${fmt(r.coins[lv])}</span></div><button class="btn w" data-a="ballup:${b.id}" ${can ? '' : 'disabled'}><span>Améliorer</span></button><p class="mute" style="padding:8px 0">Les éclats viennent des balles que tu reçois en double.</p></div>` : ''}`;
  }
  else if (s.k === 'gains') h = `<div class="c"><h2 class="huge">${esc(s.title)}</h2>${s.text ? `<p>${esc(s.text)}</p>` : ''}${gainsHtml(s.g)}${btn('close', 'Continuer', 'big sun')}</div>`;
  else if (s.k === 'profile') h = profileHtml(s.d, false);
  else if (s.k === 'friend') { const f = S.fr.list.find((x: Any) => x.uid === s.uid); if (!f) return ''; h = `<div class="show">${face(f, '', 'xl')}<h2 data-fit>${esc(f.name)}</h2>${titre(f.title)}<div>${status(f)}</div></div>${f.st === 'free' || (f.st === 'off' && f.nt) ? `<div class="grid2">${btn(`playwith:${f.uid}:duel`, 'L’affronter', 'blue')}${btn(`playwith:${f.uid}:duo`, 'Faire équipe', 'sun')}</div>` : f.st === 'room' ? (f.code ? btn('accept:' + f.code, 'Rejoindre son salon', 'big blue') : '<p class="mute c">Son salon est complet.</p>') : f.live ? btn('watch:' + f.uid, 'Observer sa partie', 'big blue', 'eye') : ''}${f.duo.w + f.duo.l ? `<p class="c">En équipe : ${pl(f.duo.w, 'victoire')}, ${pl(f.duo.l, 'défaite')}.</p>` : ''}${f.last && (f.st === 'free' || f.st === 'room' || (f.st === 'off' && f.nt)) ? `<div style="margin-top:10px">${btn('rematch:' + f.uid, `Proposer une revanche (${{ duel: '1v1', duo: '2v2', trio: '3v3', ffa: 'à quatre' }[f.last as string] ?? '1v1'})`, 'red w')}</div>` : ''}<div style="margin-top:10px">${btn('dm:' + f.uid, f.un ? `Lire ses messages (${f.un})` : 'Lui écrire', 'w', 'chat')}</div><div class="row" style="margin-top:10px">${btn('profile:' + f.uid, 'Son historique', 'glass grow')}${btn('unfriend:' + f.uid, s.sure ? 'Confirmer ?' : 'Retirer', 'glass grow')}</div>`; }
  else if (s.k === 'look') h = lookHtml();
  else if (s.k === 'feats') h = `${title('cup', 'Prestige')}<p class="c mute">Un record de points et des exploits ouvrent chaque cadre. Il reste à toi pour toujours, même si ton classement baisse, et ne change rien au jeu.</p>${pr.PRESTIGE.map((x, i) => `<div class="li pli ${i < S.me.p.pres ? '' : 'no'}">${framed(i + 1, face({ ...self(), pres: 0 }))}<b class="grow num">Record de ${fmt(x.elo)}<small>${pl(x.feats, 'exploit')}</small></b>${i < S.me.p.pres ? icon('check') : ''}</div>`).join('')}<h3 class="cap">Exploits<span class="of num">${pr.featsOf(S.me.p)} sur ${pr.FEATS.length}</span></h3>${pr.FEATS.map(([t, ok]) => `<div class="li ${ok(S.me.p.tot) ? '' : 'done'}"><b class="grow">${t}</b>${ok(S.me.p.tot) ? icon('check') : ''}</div>`).join('')}`;
  else if (s.k === 'odds') h = oddsHtml();
  else if (s.k === 'photo') h = photoHtml();
  else if (s.k === 'atout') {
    const id = s.id as PowerId, q = POWERS[id], p: pr.Profile = S.me.p, own = p.cards.includes(id), on = p.powers.includes(id), n = p.stock[id] ?? 0;
    const one = precious(id), lone = one ? p.powers.findIndex(precious) : -1, full = n >= CARD_CAP[q.rar], short = q.price - p.coins;
    h = `<div class="show">${atout(id, 'xl' + (own && n ? '' : ' no'), 'div', own ? n : undefined)}${rarBadge(q.rar)}<p>${q.desc}</p><p class="mute">Une carte = une utilisation. ${one ? 'Une seule fois par partie, et une seule carte Légendaire ou Mythique équipée.' : 'Une fois par manche.'} Réserve : ${n} sur ${CARD_CAP[q.rar]}.</p></div>
    <button class="btn big ${on || !own ? 'sun' : 'glass'}" data-a="buy:card:${id}" ${full || short > 0 ? 'disabled' : ''}><span>${full ? 'Réserve pleine' : 'Acheter 1 carte'}</span>${full ? '' : `${art('coin')}<span class="num">${fmt(q.price)}</span>`}</button>${!full && short > 0 ? `<p class="mute c">Il te manque ${fmt(short)} pièces. Elle se trouve aussi dans les coffres.</p>` : ''}
    ${on ? '<p class="lab c">Équipée</p>' : own ? `<p class="lab c">La mettre à la place de</p><div class="${lone < 0 ? 'grid2' : ''}">${p.powers.map((x, i) => (lone >= 0 && i !== lone ? '' : `<button class="btn ${i ? 'blue' : 'sun'} ${lone < 0 ? '' : 'big'}" data-a="power:${i}:${id}"><span>${POWERS[x].name}</span></button>`)).join('')}</div>` : ''}`;
  }
  else if (s.k === 'card') h = cardHtml(s.d);
  else if (s.k === 'menu') h = `${title('gear', 'Menu')}${game.m?.phase === 'done' ? '' : '<p class="c mute">La partie continue pendant ce temps.</p>'}${volumes()}<div class="row" style="margin-top:18px">${btn('askquit', game.me < 0 ? 'Arrêter d’observer' : 'Quitter', 'red grow')}${btn('close', 'Reprendre', 'sun grow')}</div>`;
  else if (s.k === 'ropts') h = roomOptsHtml();
  else if (s.k === 'event') { cls = 'xmas'; h = eventHtml(); }
  else if (s.k === 'news') h = newsHtml(s.all);
  else if (s.k === 'settings') h = `${title('gear', 'Réglages')}${volumes()}<p class="lab">Vibrations</p>${seg('pref:haptic', [[true, 'Oui'], [false, 'Non']], prefs.haptic)}${notifs()}${ev() ? `<p class="lab">Ambiance festive</p>${seg('pref:fest', [[true, 'Oui'], [false, 'Non']], prefs.fest)}` : ''}<p class="mute">Toutes les recherches te proposent de vrais joueurs s’il y en a, sinon des joueurs virtuels. Leur niveau varie. En tournoi, ils sont tirés au sort. Tes amis sont de vraies personnes.</p>${S.room || S.queue || game.m ? '' : btn('tuto', 'Revoir le tutoriel', 'w')}${btn('news:all', 'Mises à jour du jeu', 'w')}${(navigator as Any).standalone === false ? '<p class="mute">Plein écran sur iPhone : Partager, puis « Sur l’écran d’accueil ».</p>' : ''}${document.fullscreenEnabled ? btn('full', 'Plein écran', 'glass w') : ''}<div style="height:10px"></div>${btn('logout', 'Se déconnecter', 'red w')}<p class="c legl"><button class="lnk" data-a="legal">Mentions légales</button></p>`;
  else if (s.k === 'swap') h = swapHtml(s.i);
  else if (s.k === 'pack') h = packHtml(s);
  else if (s.k === 'legal') h = `${title('task', s.sale ? 'Conditions' : 'Mentions')}<div class="legal">${legalText(s.v, s.sale)}</div>`;
  else if (s.k === 'trades') h = tradesHtml(s.list);
  else if (s.k === 'quit') h = `<h2 class="huge c">Quitter ?</h2><p class="c">Ta partie sera terminée sans toi et comptera comme une défaite.</p><div class="row" style="margin-top:16px">${btn('close', 'Rester', 'sun grow')}${btn('quit', 'Quitter', 'red grow')}</div>`;
  return `<div class="sheet ${cls}" data-a="close"><div data-stop><button class="x" data-a="close" aria-label="Fermer">${icon('close')}</button>${h}</div></div>`;
}
/** Le classement d'un joueur, le même dans tous les modes, et son record. */
const standing = (r: Any) => `<div class="stand">${emb(r.rating)}<span>${elo(r.rating)}<small class="num">record ${fmt(r.peak)}</small></span>${flamme(r.streak)}</div>`;
/** Fiche d'un joueur, ouverte en touchant sa photo : tout ce qui n'a pas à rester affiché pendant la partie. */
/** Notifications de cet appareil : un choix par type. */
const notifs = () => { const s = notif.state(); if (s === 'none') return ''; return `<p class="lab">Notifications sur ce téléphone</p>${s === 'ok' ? `<div class="ntfs">${notif.KINDS.map(([k, n]) => `<div><span>${n}</span>${seg('notif:' + k, [[true, 'Oui'], [false, 'Non']], notif.on(k))}</div>`).join('')}</div>` : `<p class="mute">${s === 'safari' ? 'Sur iPhone, ajoute d’abord le jeu à l’écran d’accueil : Partager, puis « Sur l’écran d’accueil ». Ouvre-le depuis son icône et reviens ici.' : 'Elles sont bloquées pour le jeu. Autorise-les dans les réglages du téléphone.'}</p>`}`; };
const volumes = () => ([['music', 'Musique'], ['ball', 'Balle et frappes'], ['field', 'Terrain et rebonds'], ['ui', 'Interface et récompenses']] as const).map(([k, n]) => `<label class="lab" for="v_${k}">${n}</label><input type="range" id="v_${k}" data-vol="${k}" min="0" max="1" step="0.05" value="${prefs[k]}">`).join('');
/** Fiche ouverte pendant une partie : posée sous le tableau de marque, à la couleur de l'équipe, sans arrêter le jeu. */
function miniHtml(d: Any): string {
  const box = (n: string, v: string | number, c = '') => `<div class="${c}"><small>${n}</small><span>${v}</span></div>`, gr = d.rank?.rating ?? d.gr ?? 1000, st = d.st ? box('Force', d.st.pow) + box('Précision', d.st.pre) : '';
  return `<div class="mini" style="--c:${TEAM[S.sheet.team ?? 0]}"><button class="x" data-a="close" aria-label="Fermer">${icon('close')}</button><div class="in"><div class="star num"><span>${art('wstar')}<b>${d.lvl}</b></span>${d.xp === undefined ? '' : `<i><u style="width:${Math.round(d.xp * 100)}%"></u></i>`}</div><div class="tri2">${ballCv(BALL.has(d.ball) ? d.ball : 'atlas', 110)}${framed(d.pres, face(d, '#fff', 'xl'))}${emb(d.gr ?? 1000)}</div><h2 data-fit>${esc(d.name)}</h2>${titre(d.title)}${d.uid ? '' : '<p>Joueur virtuel</p>'}
  <div class="mt num">${box('Classement', `${emb(gr)}${fmt(gr)}`, d.st || d.rank ? '' : 'all')}${d.rank ? box('Réussite', d.wins + d.losses ? pct(d.wins, d.losses) : '–') : ''}${st}${d.games === undefined ? '' : `<div class="all"><small>Tournois, victoires, trous en un</small><span>${art('cup')}${fmt(d.tours)}</span><span>${icon('check')}${fmt(d.wins)}</span><span>${art('flag')}${fmt(d.hio)}</span></div>`}</div>${d.rec?.length ? pills(d.rec) : ''}${d.rel === 'none' ? btn('befriend:' + d.uid, 'Ajouter en ami', 'sun w sm', 'plus') : d.rel === 'wait' ? '<p>Demande d’ami en attente.</p>' : ''}</div></div>`;
}
function cardHtml(d: Any): string {
  const n = (d.wins ?? 0) + (d.losses ?? 0), f = d.rel === 'ok' ? S.fr.list.find((x: Any) => x.uid === d.uid) ?? { uid: d.uid, ...d.now } : null;
  if (!d.uid) return `<div class="show">${framed(d.pres, face(d, '', 'xl'))}<h2 data-fit>${esc(d.name)}</h2>${titre(d.title)}<p class="mute">Joueur virtuel, niveau ${d.lvl}</p></div><div class="gdx">${emb(d.gr ?? 1000)}${elo(d.gr ?? 1000)}</div>${d.st ? `<div class="pane2">${gaugeOf('pow', d.st.pow)}${gaugeOf('pre', d.st.pre)}</div>` : ''}${d.rec?.length ? pills(d.rec) : ''}`;
  const res = (x: Any) => `<div class="li l5"><b class="wl ${x.win ? 'w' : ''}">${x.win ? 'V' : 'D'}</b><div class="grow"><b>${MODE[x.mode]} ${x.a}–${x.b}</b><small>contre ${esc(x.vs)}</small></div>${x.d === null ? '' : `<b class="num ${x.d < 0 ? 'neg' : 'posi'}">${x.d > 0 ? '+' : ''}${x.d}</b>`}${x.f && f && !game.m ? `<button class="pm" data-a="film:${x.f}" aria-label="Revoir cette partie">${PLAY}</button>` : ''}</div>`;
  return `<div class="fic"><div class="fch">${framed(d.pres, face(d, '', 'xl'))}<div class="grow"><h2 data-fit>${esc(d.name)}</h2>${titre(d.title)}<p class="mute">Niveau ${d.lvl}${flamme(d.rank?.streak)}</p>${f ? status(f) : ''}</div></div>
  ${f ? `<div class="row fca">${f.live && !game.m ? btn('watch:' + d.uid, 'Regarder', 'sm sun grow', 'eye') : f.st === 'free' && !game.m ? btn(`playwith:${d.uid}:duel`, 'Jouer en 1v1', 'sm sun grow') : ''}${btn('dm:' + d.uid, 'Écrire', 'sm blue grow', 'chat')}</div>` : ''}
  <div class="tiles">${[[`${emb(d.rank.rating, 'sm')}${fmt(d.rank.rating)}`, d.n ? `${nth(d.n)} mondial` : 'classement'], [fmt(d.rank.peak), 'meilleur classement'], [`${d.wins} – ${d.losses}`, 'victoires – défaites'], [n ? pct(d.wins, d.losses) : '–', 'réussite'], [d.hio, 'trous en un'], [d.tours, 'tournois gagnés']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div>
  <p class="bln${BALL.get(d.ball)?.solo ? ' uni' : ''}">${ballCv(BALL.has(d.ball) ? d.ball : 'atlas', 110)}<span>Balle<b>${esc(BALL.get(d.ball)?.name ?? 'Atlas')}</b>${BALL.get(d.ball)?.solo ? rarBadge(UNIQUE) : ''}</span></p>${d.st ? `<div class="pane2">${gaugeOf('pow', d.st.pow)}${gaugeOf('pre', d.st.pre)}</div>` : ''}${d.last?.length ? `<h3 class="cap">Trois dernières parties</h3>${d.last.map(res).join('')}` : d.rec?.length ? pills(d.rec) : ''}${d.rel === 'none' ? btn('befriend:' + d.uid, 'Ajouter en ami', 'big sun', 'plus') : d.rel === 'wait' ? '<p class="mute c">Demande d’ami en attente.</p>' : ''}</div>`;
}
const strip = (cur: string | null, a: string, training = false, only = false) => { const now = net.now(), e = ev(), extra = e ? e.courses : training ? pastEvents(now).flatMap((x) => x.courses) : [], list = only && e ? e.courses : [...COURSES, ...extra]; return `<div class="strip" data-keep="${a}"><button data-a="${a}:" class="${cur ? '' : 'on'}"><div class="rnd">?</div>Au hasard</button>${list.map((c) => `<button data-a="${a}:${c.id}" class="${cur === c.id ? 'on' : ''}"><div data-thumb="${c.id}"></div>${esc(c.name)}</button>`).join('')}</div>`; };
const rankRow = (i: number, r: Any, v: string | number, sub: string) => `<div class="rank${r.uid === S.me.id ? ' me' : ''}"><b class="pos p${i + 1}">${i + 1}</b>${r.uid ? `<button class="face" data-a="card:uid:${r.uid}" aria-label="Profil de ${esc(r.name)}">${face(r)}</button>` : face(r)}<div><b>${esc(r.name)}</b><small>${sub}</small></div><b class="val num">${v}</b></div>`;

function eventHtml(): string {
  const s = S.sheet, e: EventDef | undefined = (s.ev && EVENTS.get(s.ev)) || ev() || pastEvents(net.now())[0]; if (!e) return ''; const on = activeEvent(net.now())?.id === e.id, t = on ? s.t ?? 'play' : 'rank', st = S.me.p.ev?.[e.id] ?? { pts: 0, m: {}, got: [] }, rw = (r: Any) => `${r.ball ? ballCv(r.ball, 120) : r.avatar ? face(r) : art(r.title ? 'podium' : 'gem')}`;
  let h = `<div class="evh">${art('sapin')}<div><h2>${esc(e.name)}</h2><p>${on ? `Fin dans <b>${cdown(e.end)}</b>` : `Terminé le ${new Date(e.end).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`}</p></div></div>${on ? seg('evt', [['play', 'Jouer'], ['gifts', 'Cadeaux'], ['tasks', 'Missions'], ['rank', 'Classement']], t) : ''}`;
  if (t === 'play') h += `<p class="c">${esc(e.intro)}</p><div class="modes in">${([['evgo:duel', 'duel', '1v1'], ['evgo:duo', 'duo', '2v2'], ['evgo:ffa', 'ffa', 'À quatre']] as const).map(([a, i, n]) => `<button class="disc" data-a="${a}"><span>${art(i)}</span><b>${n}</b></button>`).join('')}</div>${btn('evgo:tour', esc(e.tour), 'big red', 'cup')}<div class="strip" data-keep="evc" style="margin-top:14px">${e.courses.map((c) => `<button data-a="evcourse:${c.id}"><div data-thumb="${c.id}"></div>${esc(c.name)}</button>`).join('')}</div><div class="legend"><span><i class="ice"></i>La glace bleue glisse</span><span><i class="sno"></i>La neige bombée freine</span></div><p class="mute c">Hors des bordures, la neige n’est qu’un décor.</p>`;
  if (t === 'gifts') h += `<p class="c"><b class="big num">${st.pts}</b> ${st.pts > 1 ? 'points' : 'point'} de Noël. Gagnes-en en jouant sur les parcours de l’événement.</p><div class="track">${e.track.map((x) => { const got = st.got.includes('t' + x.pts); return `<div class="li ${got ? 'got' : ''}"><b class="pts num">${x.pts}</b><div class="rw">${rw(x.r)}</div><b class="grow">${rewardLabel(x.r).join(', ')}</b>${got ? icon('check') : ''}</div>`; }).join('')}</div><p class="mute">Tout ce que tu gagnes reste à toi après l’événement.</p>`;
  if (t === 'tasks') h += e.missions.map((m) => { const n = st.m[m.id] ?? 0, got = st.got.includes(m.id); return `<div class="li ${got ? 'done' : ''}"><div class="grow"><b>${esc(m.name)}</b><div class="row"><div class="bar"><i style="width:${(100 * n) / m.goal}%"></i></div><span class="num">${n}/${m.goal}</span></div><small>${rewardLabel(m.r).join(', ')}</small></div>${got ? icon('check') : `<div class="rw">${rw(m.r)}</div>`}</div>`; }).join('');
  if (t === 'rank') h += S.evr === undefined ? '<p class="mute c">Chargement…</p>' : `${S.evr.mine ? `<p class="c">Tu es <b>${S.evr.mine.rank === 1 ? '1er' : S.evr.mine.rank + 'e'}</b> avec <b>${pl(S.evr.mine.pts, 'point')}</b>.</p>` : ''}<div class="ranks">${S.evr.rows.length ? S.evr.rows.map((x: Any, i: number) => rankRow(i, x, x.rating, `${pl(x.n, 'partie')}, ${pl(x.w, 'victoire')}`)).join('') : '<p class="mute c">Personne n’a encore marqué de points.</p>'}</div><p class="mute c">Indépendant du classement Elo.</p>`;
  return h;
}
function roomOptsHtml(): string {
  const r = S.room; if (!r) return ''; const o = r.opts, dis = r.host !== S.me.id || (r.tour && !r.tour.done), tour = r.mode === 'tour';
  return `${title('gear', 'La partie')}${o.lig ? '' : `<p class="lab">Mode</p>${seg('ro:mode', [['duel', '1v1'], ['duo', '2v2'], ['trio', '3v3'], ['ffa', 'À 4'], ['tour', 'Tournoi']], r.mode, dis)}`}${tour && !o.lig ? seg('ro:fmt', [['8', '8 joueurs'], ['16', '16 joueurs'], ['t', '8 équipes']], o.team === 2 ? 't' : o.size, dis) : ''}<p class="lab">Mode Mort</p>${seg('ro:mort', [[true, 'Actif'], [false, 'Coupé']], o.mort !== false, dis)}<p class="mute">${o.mort !== false ? 'Une balle poussée dans l’eau ou dans le vide revient à sa place. Si un adversaire l’a prise, elle repart de la zone de départ.' : 'Une balle poussée dans l’eau ou dans le vide revient à sa place. Si elle est prise, elle rejoue de l’endroit de son tir précédent.'}</p><p class="lab">Caractéristiques</p>${seg('ro:std', [[false, 'Les nôtres'], [true, 'Identiques']], o.std, dis)}${ev() ? `<p class="lab">Parcours</p>${seg('ro:pool', [['mix', 'Tous'], ['event', 'Noël seulement']], o.pool ?? 'mix', dis)}` : ''}${tour || dis ? '' : `<p class="lab">Premier parcours</p>${strip(o.course, 'ro:course', false, o.pool === 'event')}`}${btn('close', 'C’est bon', 'big sun')}`;
}
/** Équipe 2v2 ou 3v3 : une fois composée, on lance la recherche. Aucun réglage, les adversaires sont trouvés selon le classement de l'équipe. */
function teamHtml(): string {
  const r = S.room, trio = r.mode === 'trio', n = TEAMS[r.mode]!, host = r.host === S.me.id, hum = r.seats.filter((s: Any) => s), d = r.duo, rating = d?.elo ?? S.me.rank.rating, rdy = r.ready.includes(S.me.id), late = hum.find((s: Any) => s.uid !== S.me.id && s.on && !r.ready.includes(s.uid)), wait = host && late;
  const seat = (s: Any, i: number) => s ? `<div class="seat" style="--c:${TEAM[0]}">${s.uid === S.me.id ? face(s, '#fff') : `<button class="face" data-a="card:uid:${s.uid}" aria-label="Profil de ${esc(s.name)}">${face(s, '#fff')}</button>`}${r.ready.includes(s.uid) || s.uid === r.host ? `<span class="rdy">${icon('check', 's')}</span>` : ''}<b>${esc(s.name)}</b>${titre(s.title)}<small>${!s.on ? 'Hors ligne' : s.uid === S.me.id ? 'Toi' : r.ready.includes(s.uid) || s.uid === r.host ? 'Prêt à jouer' : 'Pas prêt'}</small>${host && s.uid !== S.me.id ? `<button class="out" data-a="kick:${s.uid}" aria-label="Retirer">${icon('close', 's')}</button>` : ''}</div>` : `<button class="seat bot" data-a="share" style="--c:${TEAM[0]}" aria-label="Inviter">${avatar('libre', '#fff')}<b>${trio ? 'Place libre' : 'Ton ami'}</b><small>${i ? 'Invite-le' : ''}</small></button>`;
  const friends = S.fr.list.filter((f: Any) => (f.st === 'free' || f.st === 'room' || (f.st === 'off' && f.nt)) && !hum.some((h: Any) => h.uid === f.uid)), crew = Math.min(S.me.p.crew ?? 0, pr.CREW), free = n - hum.length;
  const text = hum.length < 2 ? 'Ton classement. En équipe, c’est la moyenne qui compte.' : `La moyenne de vos classements.${d?.w === undefined ? '' : d.w + d.l ? ` ${pl(d.w, 'victoire')}, ${pl(d.l, 'défaite')} ensemble.` : ' Première partie ensemble !'}`;
  return `<div class="shell room"><div class="top"><button class="cog" data-a="leave" aria-label="Quitter l’équipe">${icon('back')}</button><h2 class="grow">Équipe ${n}v${n}</h2><button class="cog" data-a="settings" aria-label="Réglages">${art('gear')}</button></div><div class="scroll" id="sc">
  <div class="versus"><div class="team n${n}">${Array.from({ length: n }, (_, i) => seat(hum[i], i)).join('')}</div></div>
  <div class="league${trio ? ' slim' : ''}">${emb(rating)}${elo(rating)}<p class="mute">${text}</p>${trio ? `<div class="crew">${chestPic(2)}<div class="grow"><b>Coffre d’équipe</b><small>${pl(pr.CREW, 'victoire')} en 3v3</small></div><span>${Array.from({ length: pr.CREW }, (_, i) => `<i class="${i < crew ? 'on' : ''}"></i>`).join('')}</span></div>` : ''}</div>
  ${free ? `<div class="invite"><div><small>Code de l’équipe</small><div class="bigcode">${r.code}</div></div>${btn('share', 'Inviter', 'blue', 'share')}</div>${friends.length ? `<div class="calls">${friends.map((f: Any) => `<button data-a="invite:${f.uid}">${face(f, '', 'sm')}<i class="st ${f.st}"></i><span>Inviter ${esc(f.name)}</span></button>`).join('')}</div>` : ''}` : ''}
  </div><div class="foot">${host ? `<button class="gobtn gt g${pr.tierOf(rating)}" data-a="start" ${wait ? 'disabled' : ''}><span>${wait ? `On attend ${esc(late.name)}` : 'Jouer'}</span></button>${free ? `<p class="mute c">${trio ? `${free > 1 ? 'Deux joueurs virtuels complètent' : 'Un joueur virtuel complète'} l’équipe.` : 'Sans ami, un équipier virtuel joue avec toi.'}</p>` : ''}` : `<button class="gobtn ${rdy ? 'wait' : ''}" data-a="ready:${rdy ? '' : 1}"><span>${rdy ? 'On attend l’hôte…' : 'Je suis prêt'}</span></button>`}</div></div>`;
}
function roomHtml(): string {
  if (S.room.opts.comp) return teamHtml();
  const r = S.room, o = r.opts, host = r.host === S.me.id, hum = r.seats.filter((s: Any) => s), t = r.tour, busy = t && !t.done, tour = r.mode === 'tour';
  const seat = (i: number, team: number) => { const s = r.seats[i], rd = s && (r.ready.includes(s.uid) || s.uid === r.host); return s ? `<div class="seat" style="--c:${TEAM[team % 4]}"><button class="face" data-a="card:uid:${s.uid}" aria-label="Profil de ${esc(s.name)}">${face(s, '#fff')}</button>${rd ? `<span class="rdy">${icon('check', 's')}</span>` : ''}<b>${esc(s.name)}</b>${titre(s.title)}<small>${!s.on ? 'Hors ligne' : s.uid === r.host ? 'Hôte' : rd ? 'Prêt' : 'Pas prêt'}</small>${host && s.uid !== S.me.id && !busy ? `<button class="out" data-a="kick:${s.uid}" aria-label="Retirer">${icon('close', 's')}</button>` : ''}</div>` : `<button class="seat bot" data-a="seat:${i}" style="--c:${TEAM[team % 4]}" ${busy ? 'disabled' : ''}>${avatar('libre', '#fff')}<b>Place libre</b><small>Joueur virtuel à votre niveau</small></button>`; };
  const side = (a: number[], tm: (i: number) => number) => `<div class="team n${a.length}">${a.map((i) => seat(i, tm(i))).join('')}</div>`, VS = '<div class="vs">VS</div>'; let seats = '';
  if (r.mode === 'duel') seats = side([0], () => 0) + VS + side([1], () => 1); else if (r.mode === 'duo') seats = side([0, 1], () => 0) + VS + side([2, 3], () => 1); else if (r.mode === 'trio') seats = side([0, 1, 2], () => 0) + VS + side([3, 4, 5], () => 1); else if (r.mode === 'ffa') seats = side([0, 1], (i) => i) + VS + side([2, 3], (i) => i);
  else if (!t) seats = `<div class="team tourn">${r.seats.map((s: Any, i: number) => (s ? seat(i, o.team === 2 ? i >> 1 : i) : '')).join('')}</div><p class="c shd">${o.team === 2 ? 'Équipes de deux, dans l’ordre d’arrivée. ' : ''}De vrais joueurs prennent d’abord les places libres.</p>`;
  const others = hum.filter((s: Any) => s.uid !== S.me.id), wait = others.filter((s: Any) => s.on && !r.ready.includes(s.uid)), friends = S.fr.list.filter((f: Any) => (f.st === 'free' || f.st === 'room' || (f.st === 'off' && f.nt)) && !hum.some((h: Any) => h.uid === f.uid)), rdy = r.ready.includes(S.me.id);
  const sum = [o.lig ? '4 équipes' : tour ? (o.team === 2 ? '8 équipes' : o.size + ' joueurs') : null, tour ? null : 'privé', 'deux manches', o.mort !== false ? 'mode Mort' : null, o.std ? 'à armes égales' : null, o.course ? course(o.course).name : o.pool === 'event' ? 'parcours de Noël' : null].filter(Boolean).join(', ');
  return `<div class="shell room"><div class="top"><button class="cog" data-a="${tour && t ? 'tourmenu' : 'leave'}" aria-label="${tour && t ? 'Revenir au menu' : 'Quitter le salon'}">${icon('back')}</button><h2 class="grow">${o.lig ? 'Ligue 2v2' : o.pool === 'event' && tour ? esc(ev()?.tour ?? 'Tournoi') : MODE[r.mode]}</h2><button class="cog" data-a="settings" aria-label="Réglages">${art('gear')}</button></div><div class="scroll" id="sc">
  ${busy ? '' : `<div class="invite"><div><small>Code du salon</small><div class="bigcode">${r.code}</div></div>${btn('share', 'Inviter', 'blue', 'share')}</div>`}
  ${t ? (t.lig ? ligue(t) : bracket(t)) : ''}${tour && t ? '' : `<div class="versus">${seats}</div>`}
  ${busy ? '' : `<button class="opts" data-a="ropts">${art('gear')}<span>${esc(sum[0].toUpperCase() + sum.slice(1))}</span><b>${host ? 'Changer' : 'Voir'}</b></button>${friends.length ? `<div class="calls">${friends.map((f: Any) => `<button data-a="invite:${f.uid}">${face(f, '', 'sm')}<i class="st ${f.st}"></i><span>Inviter ${esc(f.name)}</span></button>`).join('')}</div>` : ''}`}
  </div>${busy && myPair(t) && !t.go?.includes(S.me.id) ? `<div class="foot"><button class="gobtn" data-a="tourgo"><span>Jouer</span></button></div>` : ''}${busy && !(myPair(t) && !t.go?.includes(S.me.id)) ? `<div class="foot">${livePairs(t).slice(0, 1).map((u) => btn('watch:' + u.uid, `Regarder ${esc(u.name)}`, 'sun', 'eye')).join('')}${btn('tourmenu', 'Retour au menu', 'blue')}</div>` : ''}${busy ? '' : t?.lig && !ligOpen(net.now()) ? `<div class="foot"><p class="mute c">Prochaine Ligue dans <b>${short(ligTurn(net.now()))}</b></p>${btn('tourmenu', 'Retour au menu', 'blue')}</div>` : `<div class="foot">${host ? `<button class="gobtn" data-a="start" ${wait.length ? 'disabled' : ''}><span>${wait.length ? `On attend ${esc(wait[0].name)}` : t ? (t.lig ? 'Nouvelle Ligue' : 'Nouveau tournoi') : 'C’est parti !'}</span></button>` : `<button class="gobtn ${rdy ? 'wait' : ''}" data-a="ready:${rdy ? '' : 1}"><span>${rdy ? 'On attend l’hôte…' : 'Je suis prêt'}</span></button>`}</div>`}</div>`;
}
/** Joueurs du tournoi dont le match se joue en ce moment : on peut les regarder. */
const livePairs = (t: Any): Any[] => (t.done ? [] : (t.stages.at(-1) ?? []).filter((p: Any) => p.live).map((p: Any) => S.room.seats.find((s: Any) => s && s.uid !== S.me.id && [p.a, p.b].some((e: number) => t.entries[e].uids.includes(s.uid)))).filter(Boolean));
/** Toujours en course : ni battu, ni tournoi fini. */
const inTour = (t: Any) => !!t && !t.done && (!!t.lig || !t.stages.some((s: Any) => s.some((p: Any) => p.win >= 0 && t.entries[p.win ? p.a : p.b].uids.includes(S.me.id))));
/** Mon match du tour en cours, s'il reste à jouer. */
const myPair = (t: Any) => { const p = t.done ? null : t.stages.at(-1)?.find((q: Any) => q.win < 0 && [q.a, q.b].some((e: number) => t.entries[e].uids.includes(S.me.id))); return p ?? null; };
function tourText(t: Any): string {
  const p = myPair(t); if (p) return t.go?.includes(S.me.id) ? `On attend ${esc([p.a, p.b].flatMap((e: number) => t.entries[e].uids).filter((u: string) => !t.go.includes(u)).map((u: string) => S.room.seats.find((s: Any) => s?.uid === u)?.name).filter(Boolean).join(' et ') || 'le début du match')}…` : t.pub ? 'Lance ton match : ton adversaire t’attend peut-être.' : 'Prends ton temps : ton match commence quand tu le lances.';
  if (t.lig) return 'L’autre match de la journée se termine.';
  const alive = t.stages.at(-1)?.some((q: Any) => q.win >= 0 && t.entries[q.win ? q.b : q.a].uids.includes(S.me.id)); return alive ? 'Tu es qualifié ! Les autres matchs se terminent.' : 'Le tournoi continue sans toi.';
}
/** Ce que gagne le vainqueur, en plus des points de chaque match. */
const prizeHtml = (t: Any) => { const x = pr.TOUR_PRIZE[pr.tourTier(t.size, t.r ?? pr.START_ELO)]; return `<div class="tpz num" aria-label="Prix du vainqueur"><small>Pour le vainqueur</small>${chestPic(x.chest)}<span>${art('gem')}${x.gems}</span><span>${art('coin')}${fmt(x.coins)}</span><span>Balle rare ou mieux</span></div>`; };
function pairHtml(t: Any, p: Any): string { const sc = p.score.split(' – '), see = p.live && !myPair(t) ? S.room.seats.find((s: Any) => s && s.uid !== S.me.id && [p.a, p.b].some((e: number) => t.entries[e].uids.includes(s.uid))) : null; return `<div class="pair">${see ? `<button class="see" data-a="watch:${see.uid}" aria-label="Regarder le match de ${esc(see.name)}">${icon('eye', 's')}</button>` : ''}${[p.a, p.b].map((e: number, q: number) => { const E = t.entries[e]; return `<div class="${p.win >= 0 ? (p.win === q ? 'won' : 'lost') : ''} ${E.uids.includes(S.me.id) ? 'hum' : ''}"><span>${esc(E.name)}</span>${E.r ? `<em class="num">${fmt(E.r)}</em>` : ''}${p.win >= 0 ? sc[q] : see || p.wait ? '' : '…'}</div>`; }).join('')}</div>`; }
/** Ce que rapporte chaque place de la Ligue. */
const ligPrizes = () => `<div class="lgz num">${LIG_PRIZE.map((z, i) => `<div><b>${i ? i + 1 + 'e' : '1er'}</b>${z.chest === undefined ? '' : chestPic(z.chest)}<span>${art('coin')}${z.coins}</span>${z.gems ? `<span>${art('gem')}${z.gems}</span>` : ''}</div>`).join('')}</div>`;
/** Ligue 2v2 : classement, puis les trois journées. */
function ligue(t: Any): string {
  const rows = ligTable(t.stages, (e) => t.entries[e].r), win = t.done ? t.entries[rows[0].e] : null;
  return `${win ? `<div class="champ">${art('cup')}<div><small>Vainqueur</small><h2>${esc(win.name)}</h2></div></div>` : ''}<table class="lgt num"><thead><tr><th></th><th>Équipe</th><th>J</th><th>+/−</th><th>Pts</th></tr></thead><tbody>${rows.map((r, i) => { const E = t.entries[r.e]; return `<tr class="${E.uids.includes(S.me.id) ? 'hum' : ''}"><td>${i + 1}</td><td><span>${esc(E.name)}</span></td><td>${r.n}</td><td>${r.diff > 0 ? '+' : r.diff < 0 ? '−' : ''}${Math.abs(r.diff)}</td><td><b>${r.pts}</b></td></tr>`; }).join('')}</tbody></table>${t.done ? '' : `<p class="c shd">${tourText(t)}</p>`}
  <div class="lgj">${LIG_PLAN.map((l, i) => `<h3>Journée ${i + 1}</h3><div>${l.map(([a, b]) => pairHtml(t, t.stages[i]?.find((p: Any) => p.a === a && p.b === b) ?? { a, b, win: -1, score: '', wait: true })).join('')}</div>`).join('')}</div>`;
}
function bracket(t: Any): string {
  const n = Math.log2(t.size), names = ['Finale', 'Demi-finales', 'Quarts', 'Huitièmes'], cols: string[] = [];
  for (let i = 0; i < n; i++) { const st = t.stages[i], cnt = t.size / 2 ** (i + 1); cols.push(`<div><h3>${names[n - 1 - i]}</h3>${Array.from({ length: cnt }, (_, k) => { const p = st?.[k]; if (!p) return '<div class="pair none"><div>À venir</div><div>À venir</div></div>'; return pairHtml(t, p); }).join('')}</div>`); }
  const f = t.stages[n - 1]?.[0], win = t.done && f ? t.entries[f.win === 0 ? f.a : f.b] : null;
  return `${win ? `<div class="champ">${art('cup')}<div><small>Vainqueur</small><h2>${esc(win.name)}</h2></div></div>` : ''}<div class="bracket" data-keep="br">${cols.join('')}</div>${t.done ? '' : prizeHtml(t)}<p class="c shd">${t.done ? '' : tourText(t)}</p>`;
}
/** Place dans le monde : « 1er », « 12e ». */
const nth = (n: number) => (n === 1 ? '1er' : fmt(n) + 'e');
/** Part des joueurs au même niveau ou au-dessus : « top 5 % ». */
const topOf = (n: number, all: number) => Math.max(1, Math.ceil((100 * n) / Math.max(1, all)));
const eye = (x: Any | undefined) => (x?.live && !game.m ? `<button class="pm eyeb" data-a="watch:${x.uid}" aria-label="Regarder la partie de ${esc(x.name)}">${icon('eye')}</button>` : '');
const ladRow = (x: Any, n: number, side = '', dot = '') => `<div class="rank lad${x.uid === S.me.id ? ' me' : ''}"><b class="pos p${n}">${fmt(n)}</b><button class="face" data-a="card:uid:${x.uid}" aria-label="Profil de ${esc(x.name)}">${face(x)}</button><button class="who" data-a="card:uid:${x.uid}"><b>${dot ? `<i class="st ${dot}"></i>` : ''}${esc(x.name)}</b>${titre(x.title)}</button><span class="rv"><b class="val num">${emb(x.rating, 'sm')}${fmt(x.rating)}</b>${side}</span></div>`;
/** Classement unique : sa fiche reste en haut, puis ses amis ou le monde entier. */
function comp(): string {
  const r: pr.LadderRow = S.me.rank, d = S.rows, e = ev(), past = pastEvents(net.now()), g = pr.rankOf(r.rating), fr = S.fr.list.length > 0, tab = S.lad ?? (fr ? 'fr' : 'all'), st = new Map<string, Any>(S.fr.list.map((x: Any) => [x.uid, x])), wl = (x: Any) => `<small class="num">${x.w} V, ${x.l} D</small>`;
  const row = (x: Any, n: number) => { const f = st.get(x.uid); return ladRow(x, n, wl(x), f?.st).replace('<span class="rv', (tab === 'fr' ? eye(f) : '') + '<span class="rv'); };
  const at = d ? (tab === 'fr' ? 1 + d.friends.findIndex((x: Any) => x.uid === S.me.id) : d.me.n) : 0, all = d ? (tab === 'fr' ? d.friends.length : d.total) : 0;
  const mine = `<div class="myr"><b class="pos num p${at}">${at ? fmt(at) : '–'}</b><button class="face" data-a="tab:profile" aria-label="Ton profil">${face(self())}</button><div class="grow"><div class="row"><b class="grow">${esc(S.me.name)}</b><span class="val num">${emb(r.rating, 'sm')}${fmt(r.rating)}</span></div>${titre(S.me.p.title)}<div class="bar"><i style="width:${g.pct * 100}%"></i></div><small class="num">${d ? (tab === 'fr' ? (all > 1 ? `${nth(at)} sur ${all}` : 'Aucun ami classé') : `${nth(at)} sur ${pl(all, 'joueur')}, top ${topOf(at, all)} %`) : '…'}<span>${r.w} V, ${r.l} D${tab === 'fr' ? `, record ${fmt(r.peak)}` : ''}</span></small></div></div>`;
  let list = '';
  if (!d) list = '<p class="mute c">Chargement…</p>';
  else if (tab === 'fr') list = d.friends.map((x: Any, i: number) => (x.uid === S.me.id ? '' : row(x, i + 1))).join('') || `<div class="empty">${art('friends')}<p>Ajoute des amis pour te comparer à eux.</p></div>${btn('tab:friends', 'Ajouter un ami', 'sm sun', 'plus')}`;
  else { const f = S.found; list = `<form data-f="find" class="row fnd"><input id="fq" type="text" value="${esc(S.fq ?? '')}" placeholder="Chercher un joueur" autocapitalize="off" autocorrect="off" enterkeyhint="search" maxlength="20" aria-label="Pseudo du joueur"><button class="btn sm"><span>Chercher</span></button>${f ? `<button type="button" class="btn sm glass" data-a="nofind" aria-label="Effacer la recherche">${icon('close')}</button>` : ''}</form>${f ? (f.rows.length ? f.rows.map((x: Any) => row(x, x.n)).join('') : `<p class="mute c">Aucun joueur ne porte ce pseudo.</p>`) : d.top.map((x: Any) => (x.uid === S.me.id ? '' : row(x, x.n))).join('') + (d.near.length ? `<h3 class="cap">Autour de toi</h3>${d.near.map((x: Any) => row(x, x.n)).join('')}` : '')}${!f && (e || past.length) ? `<p class="c"><button class="lnk" data-a="evrank">${e ? 'Classement de Noël' : 'Événements passés'}</button></p>` : ''}`; }
  return `${title('podium', 'Classement', `<span class="tag two">Saison ${S.me.season.n}<br>${left(S.me.season.end - net.now())}</span>`)}<div class="ladt">${seg('lad', [['all', 'Global'], ['fr', 'Amis']], tab)}${mine}</div><div class="ranks">${list}</div>`;
}
const duoRow = (x: Any) => `<div class="li">${face(x.mate)}<div class="grow"><b>Avec ${esc(x.mate.name)}</b><small>${x.w} V, ${x.l} D</small></div></div>`;
/** Les vraies chances de trouver cette balle dans un coffre, pour ce joueur. */
const oneIn = (v: number) => (v >= 0.1 ? `${Math.round(v * 100)} %` : `1 sur ${fmt(Math.round(1 / v))}`);
const chances = (p: pr.Profile, id: string) => { const l = pr.CHESTS.map((c, i) => [c.name.replace(/^Coffre /, ''), pr.ballOdds(p, id, i)] as const).filter((x) => x[1] > 0); return l.length ? `Elle sort aussi des coffres : ${oneIn(l[0][1])} ${l[0][0]}, ${oneIn(l.at(-1)![1])} ${l.at(-1)![0]}.` : ''; };
/** Les six coffres et leurs vraies chances, lues dans la table qu'utilise le serveur. */
function oddsHtml(): string {
  const nb = (v: number) => (v ? String(v).replace('.', ',') + ' %' : '–');
  return `${title('chest', 'Les coffres')}<p class="c mute">Une victoire peut t’en donner un, tiré au sort. Il contient des pièces, ${pr.CARDS} cartes d’atout et souvent une balle. Voici les vraies chances, puis celles de chaque rareté quand il y a une balle.</p>${pr.CHESTS.map((c, i) => `<div class="odd">${chestPic(i)}<div><h3>${c.name}</h3><small>${nb(pr.CHEST_DROP[i])} des coffres gagnés en match</small><div class="om num">${art('coin')}${c.coins.join(' à ')}<span>Balle : ${nb(c.ball * 100)}</span></div></div><h4>Chaque carte d’atout</h4><ul class="oc">${pr.CARD_W[i].map((v, k) => `<li style="--c:${RARITIES[k].color}"><span>${RARITIES[k].name}</span><b class="num">${nb(v)}</b></li>`).join('')}</ul><h4>Balle</h4><ul>${RARITIES.slice(0, UNIQUE).map((r, k) => `<li style="--c:${r.color};--w:${Math.max(c.w[k] ? 2 : 0, c.w[k])}%" class="${c.w[k] ? '' : 'z'}"><i></i><span>${r.name}</span><u></u><b class="num">${nb(c.w[k])}</b></li>`).join('')}</ul></div>`).join('')}<p class="mute c">Au plus tard, une balle Épique au ${pr.PITY[0]}e coffre d’affilée sans en voir, et une Légendaire au ${pr.PITY[1]}e. À rareté égale, les balles les moins chères sortent un peu plus souvent, et une balle qui te manque trois fois plus. Chaque fiche de balle donne ses chances exactes. Toutes les balles, toutes les cartes et tous les titres de coffre peuvent s’y trouver. Jamais plus de ${pr.NO_BALL} coffres d’affilée sans balle. Très rarement, un coffre cache un titre : de ${pr.TITLE_DROP[0]} % pour le bois à ${pr.TITLE_DROP[5]} % pour l’obsidienne.</p>`;
}
/** Son apparence : sa photo, son titre et ses titres. Les avatars ne se montrent qu'en choisissant de modifier le sien. */
function lookHtml(): string { const p: pr.Profile = S.me.p, l = [...p.titles].sort((x, y) => pr.titleRar(y) - pr.titleRar(x) || x.localeCompare(y)); return `${title('friends', 'Ton apparence')}<div class="show look">${face(self(), '', 'xl')}${btn('photo', 'Modifier l’avatar', 'sm blue')}<small>Titre équipé</small>${titre(p.title, 'big')}${exploit(p.title) ? `<small>${esc(exploit(p.title)!.d)}</small>` : ''}</div><h3 class="cap">Tes titres</h3><div class="tis">${l.map((t) => `<button class="${p.title === t ? 'on' : ''}" data-a="equip:title:${esc(t)}"${p.title === t ? ' aria-pressed="true"' : ''}>${titre(t)}</button>`).join('')}</div>`; }
/** Choix de l'avatar : sa propre photo, ou l'un des dessins. */
function photoHtml(): string { const p: pr.Profile = S.me.p, on = !!p.photo; return `<div class="show">${face(self(), '', 'xl')}<h2>Ton avatar</h2></div>${btn('pick', on ? 'Changer de photo' : 'Choisir une photo', 'big sun', 'plus')}${on ? `<div style="margin-top:10px">${btn('unphoto', S.sheet.sure ? 'Confirmer ?' : 'Supprimer ma photo', 'glass w')}</div><p class="mute c">Ta photo passe devant ton avatar dessiné.</p>` : '<p class="mute c">Une photo est visible par tous les joueurs.</p>'}<h3 class="cap">Avatars dessinés</h3><div class="avs">${[...pr.AVATARS, ...p.avatars.filter((a) => isEventAvatar(a))].map((a) => { const own = p.avatars.includes(a), c = pr.AVATAR_PRICE[a]; return `<button data-a="${own ? 'equip:avatar:' + a : c ? 'buy:avatar:' + a : 'locked'}" class="${own ? '' : 'no'} ${p.avatar === a ? 'on' : ''}">${avatar(a)}<small>${own ? '&nbsp;' : c ? c + ' diamants' : 'niveau'}</small></button>`; }).join('')}</div><div style="margin-top:14px">${btn('look', 'C’est bon', 'big blue')}</div>`; }
function coll(): string {
  const p: pr.Profile = S.me.p, eq = BALL.get(p.skin || p.ball)!, base = BALL.get(p.ball)!, bl = p.balls[p.ball]?.lvl ?? 1; let h = '';
  h += `<div class="stage${eq.solo ? ' uni' : ''}" style="--c:${RARITIES[eq.rar].color}">${ballCv(eq.id, 360)}<div>${eq.skin ? '<small>Balle équipée</small>' : rarBadge(eq.rar)}<h2>${eq.name}</h2>${eq.skin ? `<p class="mute">Bonus de ${base.name}</p>` : ''}${gives(base.id, bl)}</div></div>`;
  if (p.chests.length) h += `<button class="chest" data-a="chest:0" id="chest">${chestPic(p.chests[0])}<div class="grow"><h3>${pl(p.chests.length, 'coffre')} à ouvrir</h3><small>${pr.CHESTS[p.chests[0]].name}</small></div><span class="btn sm sun"><span>Ouvrir</span></span></button>`;
  h += `<button class="lnk odl" data-a="odds">Les six coffres et leurs chances</button>`;
  h += seg('coll', [['balls', 'Balles'], ['stats', 'Force'], ['powers', 'Atouts']], S.coll);
  const tile = (b: Any) => { const o = p.balls[b.id], r = RARITIES[b.rar], up = o && !b.skin && o.lvl < BALL_MAX && p.shards >= r.up[o.lvl] && p.coins >= r.coins[o.lvl], on = b.skin ? p.skin === b.id : p.ball === b.id && !p.skin; return `<button data-a="ball:${b.id}" class="${o ? '' : 'no'} ${on ? 'eq' : ''}${b.solo ? ' uni' : ''}" style="--c:${r.color}">${ballCv(b.id, 150, !!o)}<b>${b.name}</b>${b.skin ? '' : o ? `<em>niv. ${o.lvl}</em>` : `<em class="num">${art('gem')}${fmt(priceOf(b.id))}</em>`}${up ? '<span class="dot" aria-label="Amélioration possible">+</span>' : ''}</button>`; };
  if (S.coll === 'balls') {
    const th = THEMES[S.theme ?? '']; h += `<div class="thm" data-keep="thm">${[['', 'Toutes'], ...Object.entries(THEMES).map(([k, v]) => [k, v.name])].map(([k, n]) => `<button data-a="theme:${k}" class="${(S.theme ?? '') === k ? 'on' : ''}" aria-pressed="${(S.theme ?? '') === k}">${n}</button>`).join('')}</div>`;
    for (let r = RARITIES.length - 1; r >= 0; r--) { const l = BALLS.filter((b) => b.rar === r && (th ? th.ids.includes(b.id) : !b.solo || p.balls[b.id])); if (!l.length) continue; h += `<h3 class="cap">${RARITIES[r].name}<span class="of num">${l.filter((b) => p.balls[b.id]).length} sur ${l.length}</span></h3><div class="balls">${l.map(tile).join('')}</div>`; }
    if (!th) for (const e of EVENTS.values()) if (e.start <= net.now()) h += `<h3 class="cap">${esc(e.name)}<span class="of num">${e.balls.filter((b) => p.balls[b.id]).length} sur ${e.balls.length}</span></h3><div class="balls">${e.balls.map((b) => tile(BALL.get(b.id)!)).join('')}</div>`;
  }
  if (S.coll === 'stats') { const v = statsOf(p.up, p.ball, bl); h += `${STATS.map((s) => { const n = p.up[s], c = statCost(n), b = ballBonus(p.ball, bl)[s] ?? 0, up = statVal(s, n + 1) - statVal(s, n), I = STAT_INFO[s]; return `<div class="li stat">${icon(s, 'l')}<div class="grow"><div class="row"><b class="grow">${I.name}</b><em class="num">${v[s]}</em></div><div class="lvb"><i class="${s}" style="width:${(100 * statVal(s, n)) / CAP[s]}%"></i>${b ? `<i class="bb" style="width:${(100 * b) / CAP[s]}%"></i>` : ''}</div><small>${b ? `<b>${statVal(s, n)}</b> à toi <b class="bbt">+ ${b}</b> de ta balle = <b>${v[s]}</b><br>` : ''}${I.desc}</small></div>${n >= MAX_STAT ? '<b>Max</b>' : `<button class="btn sm ${p.coins >= c ? 'sun' : 'glass'}" data-a="stat:${s}"><b>+${up}</b>${art('coin')}<span>${fmt(c)}</span></button>`}</div>`; }).join('')}<p class="mute c">Au-delà de ta Précision, le trait s’ouvre : la balle part quelque part dedans. Tes adversaires progressent eux aussi avec leur classement.</p>`; }
  if (S.coll === 'powers') { h += `<div class="slots">${p.powers.map((id) => atout(id, 'big' + (p.stock[id] ? '' : ' no'), 'button', p.stock[id] ?? 0)).join('')}</div><h3 class="cap">Tes cartes<span class="of num">${p.cards.length} sur ${POWER_IDS.length}</span></h3><div class="atouts">${[...POWER_IDS].sort((a, b) => POWERS[a].rar - POWERS[b].rar || POWERS[a].price - POWERS[b].price).map((id) => atout(id, (p.stock[id] ? '' : 'no ') + (p.powers.includes(id) ? 'eq' : ''), 'button', p.cards.includes(id) ? p.stock[id] ?? 0 : undefined)).join('')}</div><p class="mute c">Touche une carte pour l’équiper ou l’acheter.</p><button class="btn glass sm" style="margin:0 auto;display:flex" data-a="odds"><span>Voir les chances</span></button>`; }
  return title('bag', 'Collection', `<span class="tag shards num" aria-label="${pl(p.shards, 'éclat')}">${art('shard')}${fmt(p.shards)}</span>`) + h;
}
function friendsHtml(): string {
  const f = S.fr, n = online().length;
  return `${title('friends', 'Amis', f.list.length ? `<span class="tag"><i class="st ${n ? 'free' : 'off'}"></i>${pl(n, 'connecté')}</span>` : '')}
  ${f.asks.length ? `<h3 class="cap">Demandes reçues</h3>${f.asks.map((x: Any) => `<div class="li">${face(x)}<b class="grow">${esc(x.name)}</b>${btn(`answer:${x.uid}:1`, 'Accepter', 'sm')}${btn(`answer:${x.uid}:`, 'Refuser', 'sm glass')}</div>`).join('')}` : ''}
  ${f.list.length ? f.list.map((x: Any) => `<div class="li fr ${x.st}"><button data-a="card:uid:${x.uid}" class="face" aria-label="Profil de ${esc(x.name)}">${face(x)}</button><button data-a="friend:${x.uid}" class="row grow"><div><b>${esc(x.name)}</b>${status(x)}</div></button><button class="pm" data-a="dm:${x.uid}" aria-label="Écrire à ${esc(x.name)}${x.un ? `, ${pl(x.un, 'message non lu', 'messages non lus')}` : ''}">${icon('chat')}${x.un ? `<span class="dot">${x.un}</span>` : ''}</button>${x.st === 'free' ? btn(`playwith:${x.uid}:duel`, '1v1', 'sm blue') + btn(`playwith:${x.uid}:duo`, '2v2', 'sm sun') : quickBtn(x)}</div>`).join('') : `<div class="empty">${art('friends')}<p>Échangez vos identifiants pour jouer ensemble.</p></div>`}${f.sent.length ? `<p class="mute c">En attente : ${f.sent.map((x: Any) => esc(x.name)).join(', ')}</p>` : ''}
  <div class="add"><small>Ton identifiant</small><div class="bigcode sel">${S.me.code}</div><form data-f="addFriend" class="row"><input id="fc" type="text" placeholder="Identifiant ou pseudo" autocapitalize="off" autocorrect="off" aria-label="Identifiant ou pseudo de ton ami"><button class="btn"><span>Ajouter</span></button></form></div><p class="c"><button class="lnk" data-a="amis">Créer ou rejoindre une partie privée</button></p>`;
}
/** Manches gagnées, les miennes d'abord ; tirs joués pour les anciennes parties en une manche. */
const tally = (h: Any, t: number) => { if (h.bo > 1) return h.mode === 'ffa' ? pl(h.wins[t], 'manche') : `${h.wins[t]} – ${h.wins[1 - t]}`; const n = h.wins.map((_: number, k: number) => h.results.reduce((a: number, r: Any) => a + (r.teams[k] ?? 0), 0)); return h.mode === 'ffa' ? pl(n[t], 'tir') : `${n[t]} – ${n[1 - t]}`; };
/** Les six cadres de prestige : acquis, puis ce qu'il reste à faire pour le suivant. */
function prestigeHtml(peak: number): string {
  const p: pr.Profile = S.me.p, n = p.pres ?? 0, x = pr.PRESTIGE[n], f = pr.featsOf(p), ok = (v: boolean, t: string) => `<span class="${v ? 'ok' : ''}">${v ? icon('check') : ''}${t}</span>`;
  return `<button class="pane2 pst" data-a="feats"><b>Prestige</b><div class="prow">${pr.PRESTIGE.map((_, i) => `<span class="${i < n ? '' : 'no'}">${framed(i + 1, face({ ...self(), pres: 0 }))}</span>`).join('')}</div>${x ? `<small>${ok(peak >= x.elo, `Record de ${fmt(x.elo)}`)}${ok(f >= x.feats, `${Math.min(f, x.feats)}/${x.feats} ${x.feats > 1 ? 'exploits' : 'exploit'}`)}</small>` : ''}</button>`;
}
/** Un replay : le terrain, ce qui s'y est passé, et la lecture en un geste. */
const filmRow = (x: FilmCard) => `<button class="li film" data-a="film:${x.id}"><i data-thumb="${x.course}"></i><div class="grow"><b>${x.kind ? esc(x.tag ?? 'Beau coup') : `<em class="wl ${x.win ? 'w' : ''}">${x.win ? 'V' : 'D'}</em>${MODE[x.mode]}<span class="num">${x.score}</span>`}</b><small>${x.kind ? esc(course(x.course).name) : `contre ${esc(x.vs)}`}</small></div><u aria-label="Regarder"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></u></button>`;
const PLAY = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5l11 7-11 7z"/></svg>', HALT = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 5h4.5v14H6zM13.5 5H18v14h-4.5z"/></svg>';
/** Tutoriel : proposé une fois à qui n'a encore jamais joué, puis disponible dans les Réglages. */
let tuto: Tuto | null = null;
const quiet = () => !(!S.me || game.m || S.room || S.seek || S.sheet || S.queue || S.opening || $('#unbox') || $('#tfx') || $('#cad') || $('#roy') || document.body.classList.contains('dming') || document.activeElement?.tagName === 'INPUT');
function learn() {
  const p = S.me.p, st = statsOf(p.up, p.ball, p.balls[p.ball]?.lvl ?? 1); document.body.classList.add('film', 'tuto');
  tuto = new Tuto(game, { ...self(), name: S.me.name, ball: p.ball, lvl: 1, team: 0, P: params(st, passives(p.ball, p.balls[p.ball]?.lvl ?? 1)), powers: [] } as ConstructorParameters<typeof Tuto>[1], taught); render(true);
}
/** Les règles, en trois lignes. */
function taught() {
  localStorage.setItem('ppl.tuto', '1'); const w = (c: string) => `<i style="background:${c}"></i>`; game.overlay = true; $('#tuto').hidden = true; sfx('level');
  $('#over').innerHTML = `<div class="veil"><div class="regles"><h1>Tu sais jouer !</h1><ul><li><span class="deux">${w(TEAM[0])}${w(TEAM[1])}</span><p><b>Chacun son tour</b>Un tir chacun, puis on recommence.</p></li><li><span>${art('flag')}</span><p><b>Le moins de tirs gagne</b>Égalité ? Un dernier tir, au plus près du centre.</p></li><li><span>${hex('impulsion')}</span><p><b>Tes atouts en haut</b>Touche-en un avant de tirer.</p></li></ul>${btn('tutojouer', 'Jouer', 'big sun')}<button class="lnk" data-a="tutoend">Plus tard</button></div></div>`;
}
function endTuto() { localStorage.setItem('ppl.tuto', '1'); tuto?.stop(); tuto = null; toMenu(); }
function tellTuto() { if (!quiet() || S.me.p.tot.games || S.me.gift || S.me.royal || localStorage.getItem('ppl.tuto')) return false; learn(); return true; }
let reel: Replay | null = null, back = '', fast = 1;
/** Commandes du replay : lecture ou pause, puis x2 et x4 (un second toucher revient à la vitesse normale). */
function reelBar() { const v = reel?.rate ?? 1; let b = $('#rbar'); if (!b) { b = document.createElement('div'); b.id = 'rbar'; document.body.append(b); } b.innerHTML = `<button data-a="rplay" aria-label="${v ? 'Pause' : 'Lecture'}">${v ? HALT : PLAY}</button>${[2, 4].map((x) => `<button data-a="rfast:${x}" class="num${fast === x ? ' on' : ''}" aria-pressed="${fast === x}">x${x}</button>`).join('')}`; }
/** Résultat d'une manche, puis de la rencontre : les mêmes tableaux qu'en partie. */
const SHOW: Show = { round: (m, r) => { if (r) board({ res: r, winner: -1 }); else clearOver(); }, done: () => { const f = reel?.f; if (!f || f.winner < 0) return endReel(); $('#rbar')?.remove(); game.overlay = true; const s = { ...f, deltas: {}, place: f.wins.map((w, t) => (t === f.winner ? 0 : 1 + f.wins.filter((x, k) => k !== f.winner && x > w).length)) }; result('win', f.mode === 'solo' ? 'Partie terminée' : `Victoire de ${esc(sideName(f, f.winner))}`, f.mode === 'solo' ? '' : finalCards(s), touch('Touche l’écran pour fermer'), 'reelend'); } };
/** Rend son bouton de menu à l'écran de jeu. */
function unreel() { tuto?.stop(); tuto = null; document.body.classList.remove('tuto'); $('#rbar')?.remove(); if (document.body.classList.contains('film')) { document.body.classList.remove('film'); $('[data-a=pause]').innerHTML = icon('menu'); } }
function endReel() { reel?.stop(); reel = null; const b = back; back = ''; toMenu(); if (b) void act.card('uid', b); }
async function loadFilms(uid?: string) { const id = uid ?? S.me.id; const q = await net.ask('films', { uid: id }); S.films = q.error ? { uid: id, list: [] } : { uid: id, list: q.list }; render(); }
function profileHtml(d: Any | undefined, own: boolean): string {
  if (!d) return '<p class="mute c">Chargement…</p>'; const t = d.tot, tab = S.ptab ?? 'stats';
  const line = (h: Any) => { const s = h.slots.find((x: Any) => x.uid === d.uid), win = h.winner === s?.team && !s?.quit, dl = h.deltas[d.uid], opp = h.slots.filter((o: Any) => o.team !== s?.team).map((o: Any) => o.name).join(', '); return `<details class="hs2"><summary class="li"><b class="wl ${win ? 'w' : ''}">${win ? 'V' : 'D'}</b><div class="grow"><b>${MODE[h.mode]}${h.kind === 'ranked' ? ' (vrais joueurs)' : h.lig ? ' (Ligue)' : h.kind === 'tour' ? ' (tournoi)' : ''}</b><small>contre ${esc(opp)}</small></div><div style="text-align:right"><b class="num">${h.v > 2 ? tally(h, s?.team ?? 0) : h.mode === 'ffa' ? h.wins[s.team] + (h.v ? ' tirs' : ' pts') : s?.team === 1 ? h.wins[1] + ' – ' + h.wins[0] : h.wins.join(' – ')}</b><small class="num">${dl ? (dl.d >= 0 ? '+' : '') + dl.d : new Date(h.ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</small></div></summary>${h.results.map((r: Any) => `<div class="rd"><b>${r.tie ? (r.dec ? 'Départage' : 'Tie-break') : esc(COURSES.find((c) => c.id === r.course)?.name ?? course(r.course)?.name ?? '')}</b>${r.order.map((o: Any) => `<span>${esc(h.slots[o.s]?.name ?? '')}<i class="num">${r.tie ? cm(o.d) : pl(o.shots, 'tir') + (o.t === null ? ', pas rentrée' : '')}</i></span>`).join('')}</div>`).join('')}</details>`; };
  let h = `<div class="show prof">${own ? `<button class="own" data-a="photo" aria-label="Changer ta photo">${framed(S.me.p.pres, face(self(), '', 'xl'))}<u>${icon('plus')}</u></button>` : framed(d.pres, face(d, '', 'xl'))}<h2 data-fit>${esc(d.name)}</h2>${titre(own ? S.me.p.title : d.title, 'big')}<p class="mute">Niveau ${d.lvl}, depuis le ${new Date(d.created).toLocaleDateString('fr-FR')}</p>${own ? btn('look', 'Ton apparence', 'sm blue') : ''}</div>${seg('ptab', [['stats', 'Stats'], ['hist', 'Matchs'], ['films', 'Replays']], tab)}`;
  if (tab === 'stats') h += `${own ? prestigeHtml(d.rank.peak) : ''}${standing(d.rank)}<div class="tiles">${[[t.games, 'matchs'], [t.wins, 'victoires'], [pct(t.wins, t.losses), 'réussite'], [t.fins ? dec(t.shots / t.fins) : '–', 'tirs par trou'], [t.hio, 'trous en un'], [t.tourWins, 'tournois gagnés'], [d.rank.best ?? t.best, 'record de victoires d’affilée'], [`${d.balls}/${BALLS.filter((b) => !b.solo).length}`, 'balles']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div>${d.st ? `<div class="pane2">${gaugeOf('pow', d.st.pow)}${gaugeOf('pre', d.st.pre)}</div>` : ''}${d.duos?.length ? `<h3 class="cap">Duos</h3>${d.duos.map(duoRow).join('')}` : ''}`;
  if (tab === 'hist') h += `${d.hist.length ? d.hist.map(line).join('') : '<p class="mute c">Aucun match pour l’instant.</p>'}${d.tours.length ? `<h3 class="cap">Tournois et Ligues</h3>${d.tours.map((x: Any) => `<div class="li"><b class="grow">${x.lig ? `Ligue 2v2 : ${x.place === 1 ? '1er' : x.place + 'e'}` : x.place === 1 ? 'Victoire' : x.place === 2 ? 'Finaliste' : x.place === 3 ? 'Demi-finale' : x.place <= 5 ? 'Quart de finale' : 'Huitième'}</b><small>${x.size} ${x.team === 2 ? 'équipes' : 'joueurs'}, ${x.r ? `niveau ${fmt(x.r)}` : DIFFS[Math.round(x.diff)]}</small></div>`).join('')}` : ''}${d.seasons.length ? `<h3 class="cap">Saisons passées</h3>${d.seasons.map((x: Any) => `<div class="li"><b class="grow">Saison ${x.season}</b><small>${x.w} V, ${x.l} D</small>${emb(x.rating, 'sm')}${elo(x.rating)}</div>`).join('')}` : ''}`;
  if (tab === 'films') h += !S.films || S.films.uid !== d.uid ? '<p class="mute c">Chargement…</p>' : S.films.list.length ? ([[1, own ? 'Tes plus beaux coups' : 'Ses plus beaux coups'], [0, 'Dernières rencontres']] as const).map(([k, t]) => { const l = (S.films.list as FilmCard[]).filter((x) => x.kind === k); return l.length ? `<h3 class="cap">${t}</h3>${l.map(filmRow).join('')}` : ''; }).join('') : `<p class="mute c">${own ? 'Tes prochaines rencontres se reverront ici.' : 'Aucun replay pour l’instant.'}</p>`;
  return h;
}

/** Un salon à afficher : les parties lancées seul n'en ont pas besoin. */
/** Note de mise à jour : la dernière à l'arrivée d'une version, toutes depuis les réglages. */
const noteDate = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
function noteBody(n: Note): string {
  let k = 0; const part = (t: string, l?: [string, string][]) => (l?.length ? `<h3 class="cap">${t}</h3>${l.map(([i, x]) => `<div class="nw" style="animation-delay:${(0.25 + k++ * 0.07).toFixed(2)}s">${art(i)}<p>${esc(x)}</p></div>`).join('')}` : '');
  return part('Nouveautés', n.feat) + part('Nouveau contenu', n.more) + part('Jeu amélioré', n.play) + part('Bugs corrigés', n.fix);
}
function newsHtml(all: boolean): string {
  if (all) return `${title('news', 'Mises à jour')}<div class="hist">${NOTES.map((n, i) => `<details${i ? '' : ' open'}><summary><b>${esc(n.title)}</b><small class="num">Version ${n.v}, ${noteDate(n.date)}</small></summary>${noteBody(n)}</details>`).join('')}</div>${btn('close', 'Fermer', 'big sun')}`;
  const n = NOTES[0]; return `<div class="nh"><div class="rays"></div>${art('news')}<small class="num">Version ${n.v}, ${noteDate(n.date)}</small><h2>${esc(n.title)}</h2></div>${noteBody(n)}${btn('close', 'C’est parti !', 'big sun')}`;
}
/** Une seule fois par joueur et par version, au calme : jamais pendant une partie, un salon ou une saisie. */
function tellNews() {
  if (!S.me || S.me.p.news === VERSION || S.told || game.m || S.room || S.seek || S.sheet || S.queue || document.body.classList.contains('dming') || document.activeElement?.tagName === 'INPUT') return;
  S.told = true; S.sheet = { k: 'news' }; net.send('news', { v: VERSION }); render(true); sfx('level');
}
/** Cadeau reçu : le paquet attend le calme du menu, puis s'ouvre au toucher sur la balle offerte. */
function tellGift() {
  const ro: { who: string; to: string } | undefined = S.me?.royal, who: string = ro?.who ?? S.me?.gift; if (!who || game.m || S.seek || S.sheet || S.queue || S.opening || $('#unbox') || $('#tfx') || $('#cad') || $('#roy') || S.me.p.news !== VERSION && !S.told || document.body.classList.contains('dming') || document.activeElement?.tagName === 'INPUT') return;
  if (ro) { S.opening = true; openRoyal({ ...ro, ball: 'reine', done: () => { S.opening = false; render(true); }, open: async () => { const r = await ask('gift'); if (!r) return null; const q = BALL.get(r.ball.id)!, lv = S.me.p.balls[q.id]?.lvl ?? 1; return `${rarBadge(q.rar)}<h2>${q.name}</h2><p class="sous">Reine de l’Échiquier, édition unique</p>${gives(q.id, lv)}<p class="off">Offerte par ${esc(r.who)}</p>${btn(`wear:${q.id}`, 'Équiper', 'big sun')}<button class="lnk" data-a="unbox">Plus tard</button>`; } }); return; }
  const e = document.createElement('div'), de = /^[aeiouyhàâéèêîôû]/i.test(who) ? 'd’' : 'de '; e.id = 'cad'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Cadeau');
  e.innerHTML = `<i class="ry"></i><h2>Un cadeau<br>de la part ${de}${esc(who)}</h2><button aria-label="Ouvrir le cadeau">${art('gift')}</button><p>Touche le paquet pour l’ouvrir</p>`; document.body.append(e); sfx('level');
  e.querySelector('button')!.onclick = async () => {
    if (S.opening) return; S.opening = true; e.classList.add('open'); sfx('charge', 2.09); buzz(25); const [r] = await Promise.all([ask('gift'), new Promise((f) => setTimeout(f, calm.matches ? 0 : 900))]); S.opening = false; e.remove();
    if (!r) { render(true); return; } const w = r.ball, q = BALL.get(w.id)!;
    showBall(q.id, `${rarBadge(q.rar)}<h2>${q.name}</h2><p class="new">Offerte par ${esc(r.who)}</p>${w.shards ? `<div class="gain"><span>${art('shard')}+${w.shards}</span></div>` : ''}<div class="row">${w.isNew ? btn(`wear:${q.id}`, 'Équiper', 'sun') : ''}${btn('unbox', 'Continuer', w.isNew ? 'glass' : 'sun')}</div>`);
  };
}
/** Titres gagnés : leur révélation attend le calme, après la partie, le coffre ou la note de version. */
function tellTitles() {
  const l: string[] = S.me?.p.fresh ?? []; if (!l.length || game.m || S.seek || S.sheet || S.queue || S.opening || $('#unbox') || $('#tfx') || S.me.gift || $('#cad') || S.me.p.news !== VERSION && !S.told || document.body.classList.contains('dming') || document.activeElement?.tagName === 'INPUT') return;
  S.me.p.fresh = []; net.send('vu'); reveal(l, async (t) => !!(await ask('equip', { k: 'title', v: t })), () => render(true));
}
/** Le serveur annonce une version plus récente que cette page : on la recharge une fois, au menu. */
const newer = (a: string, b: string) => { const [x, y] = a.split('.').map(Number), [z, w] = b.split('.').map(Number); return x > z || (x === z && y > w); };
function upgrade() { const v = S.me?.v; if (!v || !newer(v, VERSION) || game.m || S.room || S.seek || S.sheet || sessionStorage.getItem('ppl.v') === v || document.activeElement?.tagName === 'INPUT') return false; sessionStorage.setItem('ppl.v', v); location.reload(); return true; }
const lobby = () => !!S.room && !S.aside && !['daily', 'training'].includes(S.room.kind) && !(S.room.opts.comp && !TEAMS[S.room.mode]);
/** La musique du jeu partout ; le thème de Noël seulement pendant une rencontre jouée sur les parcours de l'événement. */
function music() { const m = game.m; setTrack(prefs.fest && !!m && m.phase !== 'done' && m.courses.slice(0, 2).every((c) => ownerOf(c)?.music === 'noel') ? 'noel' : m && m.phase !== 'done' ? 'jeu' : 'base'); }
setInterval(music, 1000);
function render(force = false) {
  const fx = fest(); document.body.classList.toggle('festive', fx); const deep = !!S.me && S.tab !== 'play' && !lobby(), flag = $('#world .flg') as unknown as SVGSVGElement | null; document.body.classList.toggle('deep', deep); if (deep) flag?.pauseAnimations(); else flag?.unpauseAnimations(); music();
  const ui = $('#ui'), act = document.activeElement as HTMLInputElement | null; if (!force && act && act.tagName === 'INPUT' && ui.contains(act) && act.type !== 'range' && S.me && !S.dirtyTab) { S.pending = true; return; } S.pending = false; S.dirtyTab = false;
  const top = $('#sc')?.scrollTop ?? 0, shTop = ($('.sheet>div') as HTMLElement | null)?.scrollTop ?? 0, key = S.me ? (S.room ? 'room' : S.tab) : S.authStep, shKey = S.sheet ? S.sheet.k + (S.sheet.id ?? '') : '', keep = new Map([...document.querySelectorAll<HTMLElement>('[data-keep]')].map((e) => [e.dataset.keep, e.scrollLeft])), vals = new Map([...ui.querySelectorAll<HTMLInputElement>('input')].map((e) => [e.id, e.value]));
  const hadSheet = !!$('.sheet'), page = S.me ? (S.room ? 'room' : S.tab) : 'auth' + S.authStep, now = performance.now();
  // L'écran est reconstruit à chaque nouvelle : les animations reprennent là où elles en étaient, grâce à un départ dans le passé.
  if (S.page !== page) { S.page = page; S.pageAt = S.page0 ? now : -1e9; S.page0 = true; setTimeout(() => ui.classList.remove('enter'), 320); }
  ui.style.setProperty('--now', `${(-now / 1000).toFixed(2)}s`); ui.style.setProperty('--in', `${Math.round(S.pageAt - now)}ms`); ui.classList.toggle('enter', now - S.pageAt < 300);
  ui.innerHTML = !S.me ? auth() : (lobby() ? roomHtml() : shell(S.tab === 'play' ? play() : S.tab === 'comp' ? comp() : S.tab === 'coll' ? coll() : S.tab === 'friends' ? friendsHtml() : S.tab === 'shop' ? shopHtml() : profileHtml(S.prof, true))) + (document.body.classList.contains('playing') ? '' : sheetHtml()) + (S.room && S.aside && !game.m && S.me ? `<div class="seek row aside"><div class="grow"><b>${TEAMS[S.room.mode] && S.room.opts.comp ? 'Ton équipe t’attend' : S.room.tour && !S.room.tour.done ? (S.room.tour.lig ? 'Ta Ligue continue' : inTour(S.room.tour) ? 'Ton tournoi continue' : 'Le tournoi continue') : 'Ton salon est ouvert'}</b><small>${S.room.seats.filter((s: Any) => s && s.uid !== S.me.id).map((s: Any) => esc(s.name)).join(', ') || 'Personne d’autre pour l’instant'}</small></div>${btn('toroom', 'Rejoindre', 'sun sm')}${`<button class="btn sm glass" data-a="leave" aria-label="Quitter le salon">${icon('close')}</button>`}</div>` : '');
  const same = S.key === key, sameSh = same && S.shKey === shKey; S.key = key; S.shKey = shKey; if (same) { if ($('#sc')) $('#sc').scrollTop = top; for (const e of ui.querySelectorAll<HTMLElement>('[data-keep]')) e.scrollLeft = keep.get(e.dataset.keep) ?? 0; for (const e of ui.querySelectorAll<HTMLInputElement>('input:not([type=range])')) if (vals.get(e.id)) e.value = vals.get(e.id)!; const sh = $('.sheet>div'); if (sh && hadSheet && sameSh) { sh.scrollTop = shTop; sh.style.animation = 'none'; $('.sheet').style.animation = 'none'; } }
  if (document.body.classList.contains('playing') && ['quit', 'card', 'menu'].includes(S.sheet?.k)) {
    const h = S.sheet.k === 'card' && game.m?.phase !== 'done' ? miniHtml(S.sheet.d) : sheetHtml(), old = $('#qs') as (HTMLElement & { h?: string }) | null; // rien de neuf : on ne touche à rien, pour ne pas perdre un geste en cours
    if (!old || old.h !== h) { const o = document.createElement('div') as HTMLElement & { h?: string }; o.id = 'qs'; o.h = h; o.innerHTML = h; if ($('#qs .mini')) o.classList.add('still'); old?.remove(); $('#over').append(o); }
  } else $('#qs')?.remove();
  dot(); chatLayout(); talkLayout();
  if (game.m || S.seek) { $('#cad')?.remove(); if ($('#roy')) { $('#roy').remove(); S.opening = false; } } else if (S.me?.gift || S.me?.royal) { clearTimeout(S.gt); S.gt = setTimeout(tellGift, 400); }
  if (S.me?.bought) { clearTimeout(S.bt); S.bt = setTimeout(tellBought, 500); }
  paint(document.body); if (S.me?.p.fresh?.length) { clearTimeout(S.ft); S.ft = setTimeout(tellTitles, 450); }
}
function paint(root: ParentNode) {
  fit(root);
  for (const e of root.querySelectorAll<HTMLElement>('[data-thumb]')) if (!e.firstChild) { const src = th(e.dataset.thumb!), c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d')!.drawImage(src, 0, 0); e.append(c); }
  for (const c of root.querySelectorAll<HTMLCanvasElement>('canvas[data-ball]')) paintBall(c);
  if (!demoOn && document.querySelector('.sheet .tdemo')) rollDemo();
}
const TILT = ['deer', 'santa', 'ginger', 'gift', 'gold', 'img'];
/** Les balles rares gardent une marge autour d'elles pour leur aura ; la feuille de style compense en agrandissant leur dessin. */
function paintBall(c: HTMLCanvasElement, t = performance.now() / 1000) { const g = c.getContext('2d')!, r = c.width / 2, b = BALL.get(c.dataset.ball!)!, fx = c.classList.contains('fx'); g.clearRect(0, 0, c.width, c.height); if ('spin' in c.dataset && !calm.matches) { drawSpin(g, b, r, r, fx ? (r * 0.94) / 1.5 : r * 0.94, t, fx); return; } drawBall(g, b, r, r, fx ? (r * 0.94) / 1.5 : r * 0.94, TILT.includes(b.pat) ? 0 : 0.5, fx ? t : -1); }
/** Fiche d'une balle : elle roule, tape un mur et tombe dans le trou, en boucle, avec tous ses vrais effets. Un toucher sur « Revoir » relance tout. */
let demoOn: HTMLCanvasElement | null = null, demoId = '', demoPath = newPath(), demoAt = 0, demoSeed = 0, demoStep = 0;
function replayDemo() { demoAt = performance.now(); demoPath = newPath(); demoSeed = Math.floor(Math.random() * 900) + 1; demoStep = 0; }
function rollDemo() {
  const c = document.querySelector<HTMLCanvasElement>('.sheet .tdemo'); if (!c) { demoOn = null; demoId = ''; return; } requestAnimationFrame(rollDemo); demoOn = c; const b = BALL.get(c.dataset.trail!)!; if (demoId !== b.id) { demoId = b.id; replayDemo(); }
  const end = DEMO.idle + DEMO.roll + lasts(b) + DEMO.rest; let t = (performance.now() - demoAt) / 1000; if (t >= end && !calm.matches) { replayDemo(); t = 0; } if (calm.matches) t = Math.min(t, DEMO.idle + DEMO.roll + lasts(b) * 0.55);
  const g = c.getContext('2d')!, w = c.width, h = c.height, r = 21, k = r / 8;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#6fbd45'; g.fillRect(0, 0, w, h); g.fillStyle = '#7cc850'; for (let i = 0; i < 12; i++) for (let j = i & 1; j < 6; j += 2) g.fillRect(i * 55, j * 55, 55, 55);
  g.scale(k, k); const W = w / k, H = h / k, d = demo(demoPath, W, H, t, 8), { x, y, fall } = d, [X, Y] = d.hole; g.fillStyle = '#c98b4e'; g.fillRect(W - DEMO.wall, 0, DEMO.wall, H); g.fillStyle = '#e8b77a'; g.fillRect(W - DEMO.wall, 0, 2.4, H);
  g.fillStyle = '#dff5c8'; g.beginPath(); g.arc(X, Y, 11.4, 0, 7); g.fill(); g.fillStyle = '#1c2330'; g.beginPath(); g.arc(X, Y, 10, 0, 7); g.fill(); drawTrail(g, b, demoPath, 8, t); g.globalAlpha = 1; if (d.hit.t > 0) drawBounce(g, b, d.hit.x, d.hit.y, 8, d.hit.t, demoSeed, 0.8);
  if (d.hit.t > 0 && demoStep < 1) { demoStep = 1; sfx('wall', 0.45, 0.5); }
  if (fall < 0) { const q = b.rar > 1 || b.skin; g.fillStyle = 'rgba(25,25,45,.3)'; g.beginPath(); g.ellipse(x + 2, y + 4, 7.6, 5.6, 0, 0, 7); g.fill(); drawBall(g, b, x, y, 8, 0, d.v < 1 && q ? t : -1); if (d.v < 1 && !q) { g.save(); g.translate(x, y); idle(g, b, 8, t, 1); g.restore(); } }
  else if (fall < lasts(b)) { drawFinish(g, b, X, Y, 9, fall, demoSeed, Y / 9); if (demoStep < 2) { demoStep = 2; sfx('hole', 1, 0.5); finishSound(b.id, 0.7); } }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
const calm = matchMedia('(prefers-reduced-motion:reduce)');
setInterval(() => { if (document.hidden || calm.matches || (document.body.classList.contains('playing') && !$('.intro'))) return; const cover = $('.sheet>div') as HTMLElement | null; for (const c of document.querySelectorAll<HTMLCanvasElement>('canvas.fx,canvas[data-spin]')) { if (cover && !cover.contains(c)) continue; const q = c.getBoundingClientRect(); if (q.bottom > 0 && q.top < innerHeight && q.width) paintBall(c); } }, 40);
void ready.then(() => { paint(document.body); }); onRoyal.push(() => paint(document.body));

// ================================================================ fins de manche et de match
/** Un résultat récent : vert gagné, rouge perdu, gris pas encore joué. */
const pills = (rec: Any[] = []) => `<div class="five" aria-label="Cinq derniers matchs">${[0, 1, 2, 3, 4].map((i) => { const r = rec[i]; return `<span class="${r ? (r[0] ? 'w' : 'l') : ''}"><b>${r ? (r[0] ? 'V' : 'D') : ''}</b><small class="num">${r ? r[1] + '–' + r[2] : ''}</small></span>`; }).join('')}</div>`;
/** Petite croix, en bas de l'écran : annule la recherche tant qu'elle dure. */
const HUNT = 2000, QUIT = () => `<button class="xq" data-a="unseek" aria-label="Annuler la recherche">${icon('close')}</button>`;
const found = () => { const o = S.queue?.o ?? 0; return o ? `${pl(o, 'joueur')} ${o > 1 ? 'trouvés' : 'trouvé'}` : 'Priorité aux vrais joueurs'; };
/** Recherche d'adversaires : écran affiché dès qu'on touche « Jouer », jusqu'à la présentation. */
function seekHtml(mode: string, m?: Any): string {
  const cup = /^(tour|lig)/.test(mode), n = TEAMS[mode] ?? 1, d = S.room?.duo, mates = (S.room?.seats ?? []).filter((s: Any) => s && s.uid !== S.me.id), me = m ? m.slots.filter((s: Any) => s.uid) : [self(), ...(n > 1 || cup ? mates : [])], rating = n > 1 ? d?.elo ?? S.me.rank.rating : S.me.rank.rating, roll = `<div class="rl"><div>${[...pr.AVATARS, pr.AVATARS[0]].map((a) => avatar(a, '#fff')).join('')}</div></div>`;
  return `<div class="hunt">${QUIT()}<h1>${n > 1 ? 'Recherche d’une équipe' : mode === 'ffa' || cup ? 'Recherche de joueurs' : 'Recherche d’un adversaire'}</h1>${m ? '' : `<small id="qn">${found()}</small>`}<div class="hs n${n}">${roll.repeat(n)}</div><div class="vs">VS</div><div class="hs n${n}">${me.slice(0, Math.max(2, n)).map((s: Any) => face(s, '#fff')).join('')}</div><p>${emb(rating)}${elo(rating)}</p></div>`;
}
function seek(mode: string) { S.sheet = null; const k = (S.seek = { t: performance.now(), mode }); game.overlay = false; $('#over').innerHTML = seekHtml(mode); render(true); setTimeout(() => { if (S.seek === k && !game.m) { if (S.queue) void act.unseek('', ''); else endSeek(); } }, 40000); }
function endSeek() { S.seek = null; clearOver(); render(true); }
/** Présentation des joueurs avant la partie. Tout vient du serveur : niveau, classement, vraies caractéristiques et derniers résultats. */
function versus(m: Any): string {
  const me = m.slots.findIndex((s: Any) => s.uid === S.me.id), mine = m.slots[me]?.team, big = m.mode === 'duel';
  const card = (s: Any) => `<div class="vc${s.uid === S.me.id ? ' mine' : ''}${s.pres ? ' pq q' + s.pres : ''}" style="--c:${TEAM[s.team]}">${s.pres ? `<span class="pfx">${'<i></i>'.repeat(s.pres > 3 ? 7 : s.pres > 1 ? 4 : 0)}</span>` : ''}<span class="fw">${framed(s.pres, face(s, '#fff'))}${mark(s)}</span><div class="who"><b>${esc(s.name)}</b>${titre(s.title)}<small>Niveau ${s.pl ?? 1}</small><span class="gd">${emb(s.gr ?? 1000)}${elo(s.gr ?? 1000)}${flamme(s.ws)}</span></div>${ballCv(BALL.has(s.ball) ? s.ball : 'atlas', 120)}${big ? pills(s.rec) : ''}</div>`;
  const side = (f: (s: Any) => boolean) => m.slots.filter(f).map(card).join(''), foes = m.mode === 'ffa' ? m.slots.filter((s: Any) => s.uid !== S.me.id).map(card).join('') : side((s) => s.team !== mine), real = !m.slots.some((s: Any) => s.bot), all = m.slots.every((s: Any) => s.team === mine || s.bot);
  return `<div class="intro ${m.mode}" data-a="pret"><h1>${m.lig ? 'Ligue 2v2' : m.kind === 'tour' ? 'Tournoi' : m.kind === 'training' ? 'Entraînement' : MODE[m.mode]}</h1><span class="kind ${real ? 'real' : ''}">${real ? 'Vrais joueurs' : all ? 'Adversaires virtuels' : m.kind === 'ranked' ? 'Vrais joueurs et joueurs virtuels' : 'Partie privée'}</span><div class="vt">${foes}</div><div class="vs">VS</div><div class="vt">${m.mode === 'ffa' ? side((s) => s.uid === S.me.id) : side((s) => s.team === mine)}</div><div id="gob">Touche l’écran pour commencer</div></div>`;
}
/** Enchaînement automatique : recherche, présentation, puis le terrain, sans décompte. */
function present(m: Any) {
  const wait = m.comp ? Math.max(0, HUNT - (S.seek ? performance.now() - S.seek.t : 0)) : 0, ok = () => game.m?.id === m.id && !game.m!.round && game.m!.phase === 'count';
  if (wait && !S.seek) over(seekHtml(m.mode, m)); S.seek = null;
  // Le minuteur d’une recherche annulée n’efface jamais la suivante.
  setTimeout(() => { if (!ok() || game.m!.t0 - net.now() < 300) { if (!S.seek && $('.hunt') && (!game.m || game.m.id === m.id)) over(''); return; } over(versus(m)); paint($('#over')); game.overlay = false; if (wait) sfx('friend'); setTimeout(() => { if (ok()) net.send('go'); }, 3400); }, wait);
}
const hideIntro = () => { $('.hunt')?.remove(); const e = $('.intro'); if (e) { e.classList.add('bye'); setTimeout(() => e.remove(), 260); } };
game.intro = hideIntro;
/** Change ce qui est affiché par-dessus le terrain, sans fermer le menu ou la fiche ouverts. */
function over(h: string) { const q = $('#qs'), o = $('#over'); o.innerHTML = h; if (q) o.append(q); }
/** Repère d'un adversaire virtuel, posé sur son portrait. */
const mark = (x: Any) => (x.uid ? '' : `<i class="vb" title="Joueur virtuel" aria-label="Joueur virtuel">${icon('bot')}</i>`);
/** Une carte par camp : portraits, noms, une ligne d'information par joueur, et le score à droite. */
const sideCard = (l: Any[], score: string | number, line: (x: Any) => string, o: { rank?: number; mine?: boolean; hit?: boolean; title?: boolean } = {}) => `<div class="rc n${l.length}${o.mine ? ' mine' : ''}${o.hit ? ' hit' : ''}" style="--c:${TEAM[l[0].team]}">${o.rank ? `<em class="rkn">#${o.rank}</em>` : ''}<div class="ppl">${l.map((x) => `<div class="pp"><span class="fw">${face(x, '#fff')}${x.pl ? `<u class="num">${art('wstar')}<b>${x.pl}</b></u>` : ''}${mark(x)}</span><div><b>${esc(x.name)}</b>${o.title ? titre(x.title) : ''}<span class="el num">${line(x)}</span></div></div>`).join('')}</div>${score === '' ? '' : `<strong class="num">${score}</strong>`}</div>`;
/** Écran de résultat : posé sur le terrain assombri, sous le tableau de marque. */
const result = (cls: string, head: string, body: string, acts = '', tap = '') => { over(`<div class="board ${cls}"${tap ? ` data-a="${tap}"` : ''}><div class="veil"><h1${head.length > 16 ? ' class="long"' : ''}>${head}</h1>${body}</div>${acts ? `<div id="acts">${acts}</div>` : ''}</div>`); if (tap) { const b = $('.board'); b.classList.add('hold'); setTimeout(() => b.classList.remove('hold'), 900); } }; // un toucher resté du dernier tir ne ferme pas l'écran
const touch = (t: string) => `<p class="tapto">${t}</p>`;
function board(q: Any) {
  const m = game.m; if (!m) return; const r = q.res, solo = m.mode === 'solo', me = game.me, team = m.slots[me]?.team, won = team === r.win, even = r.win < 0; game.overlay = true;
  const round = !r.tie, head = solo ? (r.order[0].t !== null ? 'Dans le trou !' : 'Temps écoulé') : even ? 'Manche nulle' : m.mode === 'ffa' && round ? 'Manche terminée' : me < 0 ? `${round ? 'Manche' : 'Tie-break'} pour ${esc(sideName(m, r.win))}` : round ? (won ? 'Manche gagnée !' : 'Manche perdue') : won ? 'Tie-break gagné !' : 'Tie-break perdu', next = q.winner < 0 && m.tb && !solo;
  const at = (x: Any) => r.order.find((o: Any) => m.slots[o.s] === x), line = (x: Any) => { const o = at(x); return !o ? '' : r.tie ? (m.slots.filter((s: Any) => s.team === x.team).length > 1 ? cm(o.d) : '') : solo && o.t !== null ? sec(o.t) : pl(o.shots, 'tir') + (o.t === null ? ', pas rentrée' : ''); };
  // Au tie-break, la distance retenue par le serveur remplace le score : la plus proche du centre en premier.
  const teams = [...new Set<number>(m.slots.map((x: Any) => x.team))].filter((t) => !r.tie || r.teams[t] >= 0).sort((a, b) => (r.tie ? r.teams[a] - r.teams[b] : a - b));
  result(`${r.tie ? 'tb ' : ''}mid ${solo || won || even || me < 0 ? 'win' : 'lose'}`, head, `<div class="cards c${teams.length}">${teams.map((t) => sideCard(m.slots.filter((x: Any) => x.team === t), solo ? '' : r.tie ? cm(r.teams[t]) : m.wins[t], line, { mine: t === team && !solo, hit: t === r.win })).join('')}</div>${even && !solo && !r.tie ? `<p class="note">${m.mode === 'duo' || m.mode === 'trio' ? 'Une balle rentrée de chaque côté' : 'Même nombre de tirs'} : aucun point.</p>` : ''}${next ? `<p class="note">${Math.max(...m.wins)} – ${Math.max(...m.wins)} : le tie-break décide de la rencontre.</p>` : ''}`);
  if (q.winner < 0) sfx(won ? 'coin' : 'click');
}
const sideName = (m: Any, t: number) => m.slots.filter((s: Any) => s.team === t).map((s: Any) => s.name).join(', ').replace(/, ([^,]*)$/, ' et $1');
/** Cartes de fin, dans l'ordre d'arrivée, avec le classement de chacun. Le mien part de sa valeur d'avant-match : il est animé ensuite. */
const finalCards = (s: Any, mine = -1) => { const teams = [...new Set<number>(s.slots.map((x: Any) => x.team))].sort((a, b) => (s.place?.[a] ?? (a === s.winner ? 0 : 1)) - (s.place?.[b] ?? (b === s.winner ? 0 : 1))); return `<div class="cards c${teams.length}">${teams.map((t, i) => sideCard(s.slots.filter((x: Any) => x.team === t), s.wins[t], (x) => { const d = x.uid && s.deltas[x.uid], my = x.uid && x.uid === S.me.id && d, r = my ? d.r - d.d : d ? d.r : x.gr ?? 1000; if (s.takes && x.gr === undefined) return ''; return `<span ${my ? 'data-emb' : ''}>${emb(r, 'sm')}</span><i ${my ? 'data-elo' : ''}>${fmt(r)}</i>${d && !my ? `<small class="${d.d < 0 ? 'mi' : ''}">${d.d < 0 ? '−' : '+'}${Math.abs(d.d)}</small>` : ''}`; }, { rank: i + 1, mine: t === mine, title: true })).join('')}</div>`; };
/** Coffre gagné. Celui en bois apparaît simplement ; les autres tombent, rebondissent et s'illuminent, de plus en plus fort selon leur valeur. */
const wonChest = (c: number, i: number) => !c ? `<span>${chestPic(c)}<b>${pr.CHESTS[c].name}</b></span>` : `<span class="dr" data-k="${c}" style="--c:${CHEST_TINT[c]};--k:${c};--d:${(0.45 + i * 0.5).toFixed(2)}s"><i class="pit"><i class="ry"></i><i class="hl"></i><i class="rg"></i>${c > 2 ? '<i class="rg b"></i>' : ''}${Array.from({ length: 8 + 3 * c }, (_, j) => { const a = (j / (8 + 3 * c)) * 6.283 + (j % 3) * 0.2, r = 48 + 9 * c + (j % 4) * 11; return `<u style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r * 0.8)}px"></u>`; }).join('')}${chestPic(c)}</i><b>${pr.CHESTS[c].name}</b></span>`;
/** Le son et la vibration suivent la chute de chaque coffre. */
const dropChests = () => document.querySelectorAll<HTMLElement>('.board .won .dr').forEach((e, i) => { const k = Number(e.dataset.k), at = calm.matches ? 0 : 450 + i * 500, go = (ms: number, f: () => void) => setTimeout(() => { if (e.isConnected) f(); }, ms); if (!calm.matches) go(at, () => sfx('fall')); go(at + (calm.matches ? 0 : 340), () => { sfx('cdrop', k / 5); buzz(18 + 8 * k); }); });
/** Récompenses en petites pastilles ; le détail se lit au lecteur d'écran et dans la collection. */
const chips = (g: pr.Gains) => { const l = [g.levels.length ? [art('wstar'), 'Niv. ' + g.levels.at(-1), 'Niveau ' + g.levels.at(-1)] : null, g.xp ? ['<b class="xpi">XP</b>', '+' + g.xp, g.xp + ' XP'] : null, g.coins ? [art('coin'), '+' + fmt(g.coins), pl(g.coins, 'pièce')] : null, g.gems ? [art('gem'), '+' + g.gems, pl(g.gems, 'diamant')] : null,  g.ev ? [art('sapin'), '+' + g.ev, 'Points de Noël'] : null, g.ach.length + g.unlocks.length ? [art('cup'), '+' + (g.ach.length + g.unlocks.length), [...g.ach, ...g.unlocks].join(', ')] : null].filter((x) => !!x) as string[][]; const box = g.chests.length ? `<div class="won">${g.chests.map(wonChest).join('')}</div>` : ''; const crown = g.pres ? `<div class="won"><span>${framed(g.pres, face({ ...self(), pres: 0 }))}<b>Nouveau cadre de prestige !</b></span></div>` : ''; return crown + box + (l.length ? `<div class="chips num">${l.map(([i, v, t], k) => `<span style="animation-delay:${0.15 + k * 0.07}s" title="${esc(t)}" aria-label="${esc(t)}">${i}<b>${v}</b></span>`).join('')}</div>` : ''); };
/** Gerbe d'étincelles autour de l'emblème. */
const SPARK = ['#ffe14f', '#8ff04a', '#ffffff', '#ffb02e'];
const burst = (n: number, far: number, tint = SPARK) => { const e = $('.hero .em'); if (!e) return; const b = document.createElement('div'); b.className = 'bst'; b.innerHTML = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + Math.random() * 0.3, r = far * (0.7 + Math.random() * 0.5); return `<i style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r)}px;background:${tint[i % tint.length]}"></i>`; }).join(''); e.append(b); setTimeout(() => b.remove(), 900); };
/** Couleur du halo et des particules de chaque emblème, du premier au dernier. */
const GLOW = ['#b9c6d8', '#d8e4f2', '#4fe0a8', '#b07bff', '#ff5a5a', '#9a5cff', '#ffc93e', '#ffe14f'];
/** Barre vers le prochain emblème, posé au bout, et points qu'il reste à gagner. Au dernier rang, il n'y a plus rien à atteindre. */
const goal = (v: number) => { const k = pr.rankOf(v); return `<div class="bar"><u></u><i style="width:${k.pct * 100}%"></i></div>${k.next ? emblem(k.i + 1, 'nx') : ''}`; }, togo = (v: number) => { const k = pr.rankOf(v); return k.next ? `Encore ${pl(k.next, 'point')}` : ''; };
/**
 * Le classement s'anime : le compteur défile, la barre se remplit, et l'emblème se transforme à chaque palier franchi.
 * La barre s'arrête pleine au palier, puis repart vers le suivant. Plus le rang est haut, plus la transformation est riche (classes `k1` à `k7`).
 */
async function runElo(d: Any) {
  const box = $('.hero'); if (!box) return; const from = d.r - d.d, up = d.d > 0, still = calm.matches, nap = (ms: number) => new Promise((r) => setTimeout(r, still ? 0 : ms)), way = $('.hero .way')!, left = $('.hero .togo')!;
  let tier = pr.tierOf(from), base = from, last = 0;
  const pct = (v: number) => { const lo = pr.TIERS[tier], hi = pr.TIERS[tier + 1]; return hi === undefined ? 100 : Math.max(0, Math.min(100, (100 * (v - lo)) / (hi - lo))); };
  // La part gagnée est verte, la part perdue rouge ; le reste de la barre garde sa couleur.
  const show = (v: number) => { for (const e of document.querySelectorAll('[data-elo]')) e.textContent = fmt(v); const i = way.querySelector<HTMLElement>('.bar i'), u = way.querySelector<HTMLElement>('.bar u'); if (i && u) { i.style.width = pct(Math.min(v, base)) + '%'; u.style.width = pct(Math.max(v, base)) + '%'; } const hi = pr.TIERS[tier + 1]; left.textContent = hi === undefined ? '' : `Encore ${pl(Math.max(0, hi - v), 'point')}`; };
  const swap = (k: number, v: number) => { tier = k; base = v; const r = pr.TIERS[k]; for (const e of document.querySelectorAll('[data-emb]')) e.innerHTML = emb(r, 'sm'); box.querySelector('.em>span')!.innerHTML = emb(r); way.innerHTML = goal(r); show(v); };
  const run = (a: number, b: number) => new Promise<void>((ok) => {
    const T = still ? 1 : box.classList.contains('xl') ? Math.min(2600, 700 + Math.abs(b - a) * 20) : Math.min(1600, 450 + Math.abs(b - a) * 22), t0 = performance.now(); let shown = a;
    const step = (now: number) => { if (!box.isConnected) return; const q = Math.max(0, Math.min(1, (now - t0) / T)), v = Math.round(a + (b - a) * (up ? 1 - (1 - q) ** 2 : q)); if (v !== shown || q === 1) { shown = v; show(v); if (now - last > 48) { last = now; sfx(up ? 'elo' : 'elodown', q); } } if (q < 1) requestAnimationFrame(step); else ok(); }; requestAnimationFrame(step);
  });
  show(from); await nap(750); if (!box.isConnected) return; box.classList.add('go'); if (up) { sfx('coin'); burst(10, 60); buzz(12); }
  // Victoire exceptionnelle : éclair, pluie d'étincelles pendant que le compteur s'envole.
  if (box.classList.contains('xl') && !still) { flare('#ffd23e'); sfx('level'); for (let i = 1; i < 6; i++) setTimeout(() => box.isConnected && burst(16 + 5 * i, 90 + 22 * i), i * 380); }
  // Les points de la victoire d'abord, puis le bonus de série, qui s'ajoute sous les yeux du joueur.
  let v = from; for (const stop of d.b ? [d.r - d.b, d.r] : [d.r]) {
  if (d.b && stop === d.r) { if (v !== d.r - d.b) await run(v, d.r - d.b); v = d.r - d.b; await nap(260); if (!box.isConnected) return; $('.bon')?.classList.add('on'); sfx('level'); burst(18, 95, d.s >= 20 ? ['#c08bff', '#fff', '#7a3cff'] : d.s >= 10 ? ['#5ad1ff', '#fff', '#2f7bff'] : ['#ffb02e', '#fff', '#ff5a1f']); buzz(18); await nap(420); }
  for (const end = pr.tierOf(stop); tier !== end; ) {
    const k = tier + (up ? 1 : -1), edge = up ? pr.TIERS[k] : pr.TIERS[tier]; await run(v, edge); v = edge; if (!box.isConnected) return;
    if (up) await rise(box, k, () => swap(k, edge)); else await fall(box, () => swap(k, edge)); if (!box.isConnected) return;
  }
  }
  if (v !== d.r) await run(v, d.r); show(d.r); box.classList.add('end'); if (up) { sfx('elofin'); burst(16, 85); buzz(20); }
}
const flare = (c: string) => { const f = document.createElement('div'); f.className = 'flash'; f.style.setProperty('--gl', c); $('.board')?.prepend(f); setTimeout(() => f.remove(), 900); };
/** Palier franchi : l'emblème se contracte, éclate en lumière et renaît. Les rangs élevés ajoutent des ondes, des rayons, puis tout l'écran. */
async function rise(box: HTMLElement, k: number, swap: () => void) {
  if (calm.matches) { swap(); sfx('evolve', k / 7); return; }
  const col = GLOW[k]; if (box.classList.contains('trio')) k = Math.min(7, k + 1); // le 3v3 est le mode le plus spectaculaire
  const nap = (ms: number) => new Promise((r) => setTimeout(r, ms)), em = box.querySelector<HTMLElement>('.em')!, tint = [col, '#ffffff', col, '#ffe14f'], fx = document.createElement('div');
  fx.className = 'asc'; fx.innerHTML = `${k > 2 ? '<b></b>' : ''}${'<s></s>'.repeat(k > 5 ? 3 : k > 3 ? 2 : 1)}`; box.style.setProperty('--gl', col); em.prepend(fx); box.classList.add('evo', 'k' + k); sfx('evolve', k / 7);
  await nap(620); if (!box.isConnected) return; swap(); burst(18 + 7 * k, 95 + 13 * k, tint); buzz(30 + 10 * k);
  if (k > 4) { flare(col); setTimeout(() => burst(22 + 4 * k, 150, tint), 260); }
  if (k > 5) { celebrate('confettis'); setTimeout(() => burst(44, 190, tint), 560); }
  await nap(750 + 130 * k); box.classList.remove('evo', 'k' + k); setTimeout(() => fx.remove(), 500);
}
/** Rang perdu : l'emblème s'éteint, tombe, et le précédent prend sa place. Plus court et plus sobre qu'une montée. */
async function fall(box: HTMLElement, swap: () => void) {
  if (calm.matches) return swap(); const nap = (ms: number) => new Promise((r) => setTimeout(r, ms));
  box.classList.add('dim'); buzz(30); await nap(480); if (!box.isConnected) return; swap(); await nap(420); box.classList.remove('dim');
}
/** Fin d'une partie observée. En tournoi, on reste avec son ami jusqu'au tour suivant s'il s'est qualifié. */
function watchEnd(q: Any) {
  const s = q.sum; game.overlay = true; S.more = !!q.more; if (game.m) { game.m.wins = s.wins; game.drawHud(); }
  result('win', s.mode === 'solo' ? 'Partie terminée' : `Victoire de ${esc(sideName(s, s.winner))}`, `${s.mode === 'solo' ? '' : finalCards(s)}${q.more ? '<p class="note">Si tu restes ici, son prochain match s’affichera dès qu’il le lancera.</p>' : ''}`, touch(S.room?.tour && !S.aside ? 'Touche l’écran pour revenir au tableau' : 'Touche l’écran pour revenir au menu'), 'unwatch'); sfx('win');
}
function endBoard(q: Any) {
  const s = q.sum, me = s.slots.find((x: Any) => x.uid === S.me.id), won = s.winner === me.team && !me.quit, solo = s.mode === 'solo', d = s.deltas[S.me.id], g: pr.Gains = q.gains; game.overlay = true;
  if (game.m) { game.m.wins = s.wins; game.drawHud(); } // le tableau de marque affiche lui aussi le score final
  const time = solo ? s.results[0].order[0] : null, ok = solo ? time.t !== null : won, head = solo ? (ok ? sec(time.t) : 'Temps écoulé') : s.mode === 'ffa' ? ['1er', '2e', '3e', '4e'][s.place?.[me.team] ?? 3] + ' sur 4' : d?.x ? 'Victoire exceptionnelle !' : won ? 'Victoire !' : 'Défaite';
  result((ok || solo ? 'win' : 'lose') + (d?.x ? ' xw' : ''), head, `${chips(g)}${d ? `<div class="hero ${d.d < 0 ? 'down' : ''}${d.x ? ' xl' : ''}${s.mode === 'trio' ? ' trio' : ''}"><div class="em"><span>${emb(d.r - d.d)}</span></div><div class="ct"><b class="num" data-elo>${fmt(d.r - d.d)}</b><i class="dl num">${d.d < 0 ? '−' : '+'}${Math.abs(d.d)}</i><div class="way">${goal(d.r - d.d)}</div><small class="togo num">${togo(d.r - d.d)}</small></div></div>${d.b ? `<div class="bon num"><span>Victoire <b>+${d.d - d.b}</b></span><span class="s">${flamme(d.s)}Série <b>+${d.b}</b></span></div>` : ''}` : ''}${solo ? `<p class="note">${pl(time.shots, 'tir')}${s.kind === 'daily' && ok ? `, score ${sec(time.t + 2 * time.shots + 3 * time.pen)}` : ''}</p>` : finalCards(s, me.team)}`,
    touch(q.tour ? (s.lig ? 'Touche l’écran pour voir le classement' : 'Touche l’écran pour voir le tableau') : s.kind === 'daily' ? 'Touche l’écran pour revenir au défi' : 'Touche l’écran pour revenir au menu'), q.tour ? 'toroom' : s.kind === 'daily' ? 'dailyback' : 'menu');
  if (ok) { const w = s.slots.find((x: Any) => x.team === s.winner); celebrate((solo ? me : w)?.uid === S.me.id ? me.victory ?? 'confettis' : w?.victory ?? 'confettis'); } sfx(ok ? 'win' : 'lose'); dropChests(); if (g.levels.length) setTimeout(() => sfx('level'), d ? 3400 : 900); buzz(20); if (d) void runElo(d);
}
const clearOver = () => { over(''); game.overlay = false; };
/** Pastille du bouton de chat : messages de la partie, et messages privés pour ceux qui jouent. */
function dot() { const b = $('#hud [data-a=chat]'), n = S.me ? fresh() + (game.me < 0 ? 0 : unread()) : 0, d = b.querySelector('.dot'); if (n) { if (d) d.textContent = String(n); else b.insertAdjacentHTML('beforeend', `<span class="dot">${n}</span>`); } else d?.remove(); }
function toMenu() { if (reel) { reel.stop(); reel = null; } endTalk(); clearOver(); game.close(); unreel(); S.more = false; document.body.classList.remove('watch'); render(true); }

// ================================================================ messages du serveur
/** Une finition ne se fait couper ni par la manche suivante ni par l'écran de fin : ces messages, et ceux qui les suivent, attendent qu'elle soit terminée (3 s au plus). */
const held: Any[] = []; let until = 0;
const waits = (m: Any) => !game.quiet && ((m.t === 'match' && game.m?.id === m.m.id && game.m!.t0 !== m.m.t0) || (m.t === 'match' && game.m?.id !== m.m.id) || m.t === 'end' || m.t === 'wend');
function release() { while (held.length) { if (Date.now() < until && waits(held[0])) { setTimeout(release, 40); return; } receive(held.shift()!); if (held.length && waits(held[0])) until = Date.now() + 3000; } }
net.on = (m: Any) => { if (held.length) { held.push(m); return; } if (waits(m)) { held.push(m); until = Date.now() + 3000; setTimeout(release, 40); return; } receive(m); };
const receive = (m: Any) => {
  // Recherche annulée : ce que le serveur avait déjà envoyé avant de recevoir l'annulation ne doit plus rien ouvrir.
  if (S.off && (m.t === 'match' || (m.t === 'queue' && m.on) || (m.t === 'room' && m.room && !S.room))) return;
  switch (m.t) {
    case 'me': S.me = m; notif.sync(m.vk); localStorage.setItem('ppl.known', '1'); if (upgrade()) return; if (S.tab === 'profile') void loadProfile(); if (S.back) void comeBack(); if (S.join) { const c = S.join; S.join = ''; history.replaceState(null, '', location.pathname); void ask('join', { code: c }); } render(); clearTimeout(S.nt); S.nt = setTimeout(() => { if (!tellTuto()) tellNews(); }, 700); break;
    case 'friends': S.fr = m; notif.badge(unread()); if (S.go) { const g = S.go; S.go = ''; reach(g); } render(); chatRefresh(); break; case 'dm': onDm(m); break;
    case 'events': applyEvents(m.events); render(); break;
    case 'friendOn': sfx('friend'); toast('', false, `${face(m.who, '', 'sm')}<span><b>${esc(m.who.name)}</b> vient de se connecter</span>${game.m || S.room ? '' : `<button class="btn sm sun" data-a="playwith:${m.who.uid}:duo"><span>Jouer</span></button>`}`, 5000); break;
    case 'room': { const was = S.room; S.room = m.room; if (m.room) document.querySelector(`#toasts [data-a="accept:${m.room.code}"]`)?.closest('.toast')?.remove(); if (!m.room && was && ['ropts', 'invite'].includes(S.sheet?.k)) S.sheet = null; if (m.room && m.room.code !== was?.code) S.sheet = null; if (!m.room || m.room.code !== was?.code || m.room.match) S.aside = false; else if (S.aside && !inTour(m.room.tour) && !m.room.seats.some((s: Any) => s && s.uid !== S.me?.id)) { S.room = null; void ask('leave'); } if (S.seek && m.room?.tour && !m.room.tour.done) { S.queue = null; endSeek(); } else render(); if (!m.room) tellNews(); break; }
    case 'queue':
      S.queue = m.on; if ($('#qn')) $('#qn').textContent = found(); if (m.on && !S.seek && (!game.m || game.m.phase === 'done')) { game.close(); seek(m.on.mode); } // toute l'équipe voit la recherche lancée par l'hôte
      else if (!m.on && S.seek) { const k = S.seek; setTimeout(() => { if (S.seek === k && !game.m && !S.queue) endSeek(); }, 1500); } render(); break;
    case 'photo': if (game.m) { game.m.slots[m.s].ph = m.ph; game.drawHud(); } break;
    case 'match': { closeChest(); closeCrop(); closeReveal(); if (game.m?.id !== m.m.id) S.sheet = null; S.queue = null; if (!S.seek) clearOver(); const eye = !m.m.slots.some((x: Any) => x.uid === S.me?.id && !x.left); document.body.classList.toggle('watch', eye); S.more = false; if (reel) { reel.stop(); reel = null; } unreel(); game.setMatch(m.m, S.me?.id); setTalk(m.m.id, m.m.talk); setHeads(m.m.id, m.m.crowd); render(true); if (!eye && m.m.mode !== 'solo' && !m.m.round && m.m.phase === 'count' && m.m.t0 - net.now() > 1000) present(m.m); else S.seek = null; if (m.m.phase === 'between' && m.m.results.length && m.m.winner < 0) board({ res: m.m.tie ?? m.m.results.at(-1), winner: m.m.winner }); break; }
    case 'eyes': game.onEyes(m); setHeads(m.mid, m.who); break; case 'wend': if (game.m) game.m.phase = 'done'; S.sheet = null; $('#qs')?.remove(); endTalk(); watchEnd(m); break;
    case 'go': if (game.m) { game.m.t0 = m.t0; game.m.go = m.go; const b = $('#gob'); if (b && m.go.includes(S.me.id)) b.textContent = m.t0 - net.now() > 900 ? 'On attend les autres…' : ''; } break;
    case 'skip': game.onSkip(m); break; case 'world': game.onWorld(m); break; case 'placed': game.onPlaced(m); break;
    case 'shot': game.onShot(m); break; case 'ball': game.onBall(m); break; case 'swap': game.onSwap(m); break; case 'cast': game.onCast(m); break; case 'slot': game.onSlot(m); break; case 'say': game.onSay(m); break; case 'talk': onTalk(m as never); break;
    case 'aim': game.onBotAim(m); break; case 'live': game.onLive(m); break;
    case 'round': if (game.m) { game.m.phase = 'between'; game.m.wins = m.wins; game.m.results.push(m.res); game.m.winner = m.winner; game.m.tb = m.tb; { const id = game.m.id, show = () => { if (game.m?.id !== id || game.m.phase !== 'between' || !(m.winner < 0 || m.res.tie)) return; if (game.quiet) board(m); else setTimeout(show, 60); }; setTimeout(show, m.res.tie ? 1600 : 500); } } break;
    case 'end': if (game.m) game.m.phase = 'done'; S.sheet = null; $('#qs')?.remove(); endTalk(); endBoard(m); break;
    case 'prize': S.prize = m; if (!$('.board')) showPrize(); break; // d'abord l'animation du classement, puis le prix
    case 'season': toast(`Saison ${m.season} terminée à ${fmt(m.rating)} points. Récompenses ajoutées.`); break;
    case 'void': if (game.m?.id !== m.mid) break; S.seek = null; S.sheet = null; toMenu(); toast(`${esc(m.by)} a annulé avant le début. Aucun point perdu.`); break;
    case 'toast': toast(m.msg); break;
    case 'invite': if ($(`#toasts [data-a="accept:${m.code}"]`) || S.room?.code === m.code) break; toast('', false, `${face(m.from, '', 'sm')}<span>${esc(m.from.name)} ${m.rematch ? 'veut sa revanche' : 't’invite'} (${m.team ? `${m.mode === 'trio' ? '3v3' : '2v2'} en équipe` : m.lig ? 'Ligue 2v2' : MODE[m.mode]})</span><button class="btn sm sun" data-a="accept:${m.code}"><span>Rejoindre</span></button>`); buzz(30); break;
  }
};
net.state = (up) => { $('#net').hidden = up; if (!up) { notif.offline(); return; } render(); chatReload(); if (game.m && game.me < 0 && !S.more) void net.ask('sync').then((r) => { if (!r.error && !r.match && game.m && game.me < 0 && !$('.board')) { toMenu(); toast('La partie que tu observais est terminée.'); } }); };
net.onCrowd = () => { const e = $('#onl'); if (e) e.outerHTML = crowd(); };
net.denied = () => { closeChat(); notif.badge(0, true); S.me = null; S.auth = false; S.authStep = 'login'; S.room = null; game.close(); clearOver(); render(true); };
async function loadProfile() { const d = await net.ask('profile'); if (!d.error) { S.prof = d; if (S.tab === 'profile') render(); } }
/** Prix d'un tournoi. La balle du vainqueur se dévoile d'abord, le reste s'affiche ensuite. */
function showPrize() {
  const m = S.prize; if (!m) return; S.prize = null; S.sheet = { k: 'gains', title: m.lig ? (m.place === 1 ? 'Ligue gagnée !' : `${m.place}e de la Ligue`) : m.place === 1 ? 'Tournoi gagné !' : m.place === 2 ? 'Finaliste' : 'Fin du parcours', g: m.gains }; render(true); if (m.place !== 1) return; sfx('level');
  const w = m.gains.ball, q = w && BALL.get(w.id); if (q) showBall(q.id, `${rarBadge(q.rar)}<h2>${q.name}</h2><p class="new">${w.isNew ? 'Elle rejoint ta collection' : 'Tu l’as déjà'}</p>${w.shards ? `<div class="gain"><span>${art('shard')}+${w.shards}</span></div>` : ''}<div class="row">${btn('unbox', 'Continuer', 'sun')}</div>`);
}
async function loadLadder() { render(); const d = await net.ask('ladder'); if (!d.error) { S.rows = d; render(); } }
/** Le classement ouvert suit les matchs des autres joueurs. */
setInterval(() => { if (S.me && S.tab === 'comp' && !game.m && !S.sheet && !S.room && !document.hidden && net.up) void loadLadder(); }, 20000);
async function openDaily() { const d = await ask('daily'); if (d) { S.sheet = { k: 'daily', d }; render(true); } }
const roomOpts = (s: Any): Any => ({ lvl: s.lvl, course: s.course, size: s.fmt === '16' ? 16 : 8, team: s.fmt === 't' ? 2 : 1, pool: s.pool ?? 'mix' });
async function loadEv() { const e = S.sheet?.ev ?? ev()?.id ?? pastEvents(net.now())[0]?.id; S.evr = undefined; render(true); const d = await net.ask('evladder', { ev: e }); if (!d.error) { S.evr = d; render(true); } }
const val = (v: string): any => (v === 'true' ? true : v === 'false' ? false : v === '' ? null : /^\d+$/.test(v) ? Number(v) : v);

// ================================================================ actions
const act: Record<string, (a: string, b: string) => unknown> = {
  lad(a) { S.lad = a; render(true); }, nofind() { S.found = null; S.fq = ''; render(true); },
  boutique(a) { S.stall = a; void openShop().then((r) => { if (a === 'gems' && !r.on && S.tab === 'shop') render(true); }); act.tab('shop', ''); }, stall(a) { S.stall = a; render(true); },
  async legal() { const r = await net.shop('legal'); if (!r.seller) return toast(r.error ?? 'Réessaie plus tard.', true); S.sheet = { k: 'legal', v: r.seller, sale: !!(r.seller.med || S.shop?.on) }; render(true); },
  async trades() { const r = await ask('trades'); if (r) { S.sheet = { k: 'trades', list: r.list }; render(true); } },
  swap(a) { const o = SWAPS[Number(a)], miss = o.gems - S.me.p.gems; if (S.hold) return; if (miss > 0) { sfx('error'); toast(`Il te manque ${pl(miss, 'diamant')}.`, true); return; } S.sheet = { k: 'swap', i: Number(a) }; render(true); },
  async doswap(a) {
    const i = Number(a), o = SWAPS[i], p: pr.Profile = S.me.p, c0 = p.coins, g0 = p.gems; if (S.hold) return; S.hold = { coins: c0, gems: g0 }; S.opening = true; const r = await ask('swap', { g: o.gems }); S.sheet = null; if (!r) { S.hold = null; S.opening = false; render(true); return; }
    render(true); const e = document.querySelectorAll('.offre .tre')[i], q = e?.getBoundingClientRect(), x = q ? q.left + q.width / 2 : innerWidth / 2, y = q ? Math.max(130, Math.min(innerHeight - 130, q.top + q.height / 2)) : innerHeight / 2; e?.closest('.offre')?.classList.add('part'); sfx('chest'); buzz(25);
    await Promise.all([roll(g0, g0 - r.gems, 2000, (n) => holdAt('gems', n)), fly('coins', x, y, [16, 20, 24, 30, 36, 44][i], (u) => holdAt('coins', Math.round(c0 + r.coins * u)))]); S.hold = null; S.opening = false; render(true);
  },
  pack(a) { S.sheet = { k: 'pack', id: a }; render(true); }, accord() { S.sheet.ok = !S.sheet.ok; buzz(10); render(true); },
  async payer() { const s = S.sheet; if (!s || s.busy) return; if (!s.ok) { const c = document.querySelector('.case'); c?.classList.remove('non'); void (c as HTMLElement)?.offsetWidth; c?.classList.add('non'); buzz(20); return; } s.busy = true; render(true); const r = await net.shop('pay', { pack: s.id, ok: 1 }); if (r.url && /^https:\/\/|^http:\/\/localhost/.test(r.url)) { location.href = r.url; setTimeout(() => { if (S.sheet === s) { S.sheet = null; render(true); } }, 4000); return; } s.busy = false; toast(r.error ?? 'La page de paiement n’a pas pu s’ouvrir.', true); render(true); },
  tab(a) { S.tab = a; S.found = null; S.fq = ''; S.sheet = null; if (a === 'profile') void loadProfile(); if (a === 'comp') void loadLadder(); render(true); if ($('#sc')) $('#sc').scrollTop = 0; }, step(a) { S.authStep = a; render(true); }, close() { S.sheet = null; render(true); }, settings() { S.sheet = { k: 'settings' }; render(true); },
  jouer() { void act.quick('duel', ''); }, async quick(a, b) { seek(a); if (!(await ask('quick', { mode: a, ...(b ? { pool: 'event', course: b === 'x' ? null : b } : {}) }))) { S.seek = null; clearOver(); } }, team(a) { void ask('create', { mode: a || 'duo', team2: true }); }, modes() { S.sheet = { k: 'modes' }; render(true); }, amis() { S.sheet = { k: 'amis' }; render(true); }, goto(a) { S.coll = a; S.tab = 'coll'; S.sheet = null; render(true); }, look() { S.sheet = { k: 'look' }; render(true); }, feats() { S.sheet = { k: 'feats' }; render(true); }, odds() { S.sheet = { k: 'odds' }; render(true); }, missions() { S.sheet = { k: 'missions' }; render(true); }, mt(a) { S.sheet.t = a; render(true); }, ropts() { S.sheet = { k: 'ropts' }; render(true); }, ptab(a) { S.ptab = a; if (a === 'films') void loadFilms(S.sheet?.k === 'profile' ? S.sheet.d?.uid : undefined); render(true); }, async film(a) { const q = await net.ask('film', { f: a }); if (q.error || !q.film) return toast(q.error ?? 'Ce replay n’est plus disponible.'); if (game.m) return; back = S.sheet?.k === 'card' ? S.sheet.d.uid : ''; if (back) S.sheet = null; document.body.classList.add('watch', 'film'); $('[data-a=pause]').innerHTML = icon('close'); fast = 1; reel = new Replay(game, q.film, SHOW); reelBar(); render(true); }, rplay() { if (reel) { reel.rate = reel.rate ? 0 : fast; reelBar(); } }, rfast(a) { if (reel) { fast = fast === Number(a) ? 1 : Number(a); reel.rate = fast; reelBar(); } }, reelend() { endReel(); }, tuto() { if (game.m || S.room || S.queue) return; S.sheet = null; learn(); }, tutoend() { endTuto(); }, tutojouer() { endTuto(); void act.quick('duel', ''); },
  event() { S.sheet = { k: 'event' }; render(true); }, evt(a) { S.sheet.t = a; if (a === 'rank') void loadEv(); render(true); }, evrank() { S.sheet = { k: 'event', t: 'rank' }; void loadEv(); }, evgo(a) { if (a !== 'tour') return act.quick(a, 'x'); act.sheet(a, ''); S.sheet.pool = 'event'; render(true); }, evcourse(a) { void act.quick('duel', a); },
  friend(a) { S.sheet = { k: 'friend', uid: a }; render(true); }, unfriend(a) { if (!S.sheet.sure) { S.sheet.sure = true; render(true); return; } net.send('unfriend', { uid: a }); S.sheet = null; render(true); }, async rematch(a) { if (await ask('rematch', { uid: a })) toast('Revanche proposée.'); },
  sheet(a) { S.sheet = { k: 'mode', mode: a, tm: 'solo', fmt: '8', course: null, lvl: -1 }; render(true); }, so(a, b) { S.sheet[a] = val(b); if (a === 'fmt') S.sheet.fmt = b; render(true); },
  async go() { const s = S.sheet; if (s.mode === 'lig') { if (await ask('create', { mode: 'tour', lig: true })) await ask('start'); } else if (s.mode === 'tour') { if (await ask('create', { mode: 'tour', ...roomOpts(s) })) await ask('start'); } else await ask('quick', { mode: s.tm, training: true, ...roomOpts(s) }); },
  mkroom() { const s = S.sheet; void ask('create', s.mode === 'lig' ? { mode: 'tour', lig: true } : { mode: s.mode, ...roomOpts(s) }); }, create(a) { void ask('create', { mode: a }); }, accept(a) { $('#toasts').innerHTML = ''; if (game.m && game.me < 0) act.unwatch('', ''); void ask('join', { code: a }); },
  leave() { void ask('leave'); },
  /** Du tableau au menu. Le tournoi continue : un bandeau y ramène. Battu et seul dans le salon, on le quitte pour de bon. */
  tourmenu() { const r = S.room, t = r?.tour; S.tab = 'play'; if (r && (inTour(t) || r.seats.filter((s: Any) => s).length > 1)) { S.aside = true; render(true); } else { S.room = null; void ask('leave'); render(true); } showPrize(); tellNews(); }, async start() { const o = S.room?.opts, c = o?.comp || S.room?.mode === 'tour'; if (c) { game.close(); seek(o.lig ? 'lig' : S.room.mode); } if (!(await ask('start')) && c) { S.seek = null; clearOver(); render(true); } }, ready(a) { net.send('ready', { on: !!a }); }, seat(a) { void ask('seat', { i: Number(a) }); }, kick(a) { void ask('kickout', { uid: a }); }, async invite(a) { const r = await ask('invite', { uid: a }); if (r) toast(r.far ? 'Invitation envoyée sur son téléphone.' : 'Invitation envoyée.'); },
  async playwith(a, b) { $('#toasts').innerHTML = ''; const r = await ask('create', b === 'duel' ? { mode: 'duel' } : { mode: 'duo', team2: true }); const i = r && (await ask('invite', { uid: a })); if (i) toast(i.far ? 'Invitation envoyée sur son téléphone.' : 'Invitation envoyée.'); }, ro(a, b) { void ask('opts', a === 'fmt' ? { size: b === '16' ? 16 : 8, team: b === 't' ? 2 : 1 } : { [a]: val(b) }); },
  async share() { const url = home + '#salon=' + S.room.code, text = `Rejoins-moi sur Pocket Putt League ! Salon ${S.room.code}`; try { if (navigator.share) await navigator.share({ title: 'Pocket Putt League', text, url }); else { await navigator.clipboard.writeText(url); toast('Lien copié. Envoie-le à ton ami.'); } } catch { /* partage annulé */ } },
  async unseek() {
    const m = game.m; if (S.off || (m && m.phase !== 'done' && (m.phase !== 'count' || m.round || net.now() >= m.t0))) return;
    S.off = true; S.queue = null; S.seek = null; S.sheet = null; S.tab = 'play'; const alone = () => !S.room || S.room.seats.filter((s: Any) => s).length < 2; if (alone()) S.room = null; else S.aside = true; sfx('click'); toMenu();
    const r = await net.ask('cancel'); S.off = false; if (!r.error) { if (!alone()) S.aside = true; render(true); return; }
    // Trop tard, ou connexion coupée : on revient à l'état réel du serveur.
    toast(r.error, true); const q = await net.ask('sync'); if (q.match && !game.m) net.on({ t: 'match', m: q.match }); },
  photo() { S.sheet = { k: 'photo' }; render(true); }, pick() { pickPhoto(async (d) => { const e = await savePhoto(S.me.id, d); if (!e) { S.sheet = null; render(true); sfx('coin'); toast('Ta photo est enregistrée.'); } return e; }, (e) => toast(e, true)); },
  async unphoto() { if (!S.sheet.sure) { S.sheet.sure = true; render(true); return; } const e = await savePhoto(S.me.id, null); if (e) return toast(e, true); S.sheet = null; render(true); toast('Ta photo est supprimée.'); },
  daily() { void openDaily(); }, dailygo() { void ask('dailyStart'); }, dailyback() { toMenu(); void openDaily(); },
  async login() { const r = await ask('login'); if (r) { S.sheet = { k: 'gains', title: 'Cadeau du jour', text: `Série : ${pl(r.streak, 'jour')}. Reviens demain pour la suite.`, g: r.gains }; sfx('chest'); render(true); } }, async missionsall() { const r = await ask('missions'); if (r) { S.sheet = { k: 'gains', title: 'Missions accomplies', g: r.gains }; sfx('chest'); render(true); } }, async mission(a) { const r = await ask('mission', { m: a }); if (r) { S.sheet = { k: 'gains', title: 'Mission accomplie', g: r.gains }; sfx('coin'); render(true); } },
  coll(a) { S.coll = a; render(true); }, theme(a) { S.theme = a; render(true); }, redemo() { replayDemo(); }, ball(a) { S.sheet = { k: 'ball', id: a }; render(true); }, async equip(a, b) { if (await ask('equip', { k: a, v: b })) { sfx('coin'); if (a === 'ball') S.sheet = null; render(true); } }, async ballup(a) { if (await ask('ballup', { b: a })) { sfx('level'); render(true); } }, async stat(a) { if (await ask('stat', { s: a })) { sfx('coin'); render(true); } }, async power(a, b) { if (await ask('equip', { k: 'power', i: Number(a), v: b })) { sfx('power'); S.sheet = null; render(true); toast(`${POWERS[b as PowerId].name} est équipé.`); } }, async buy(a, b) { if (!(await ask('buy', { k: a, v: b }))) return; const q = a === 'ball' ? BALL.get(b) : null; S.sheet = q ? null : S.sheet; render(true); if (!q) return void sfx(a === 'card' ? 'coin' : 'chest'); showBall(q.id, `${rarBadge(q.rar)}<h2>${q.name}</h2><p class="new">Elle rejoint ta collection</p>${gives(q.id, 1)}<p class="mute">${q.desc}</p><div class="row">${btn('wear:' + q.id, 'Équiper', 'sun')}${btn('unbox', 'Fermer', 'glass')}</div>`); }, locked() { toast('Cet avatar se gagne en montant de niveau.'); },
  async chest(a) {
    if (S.opening) return; S.opening = true; const r = await ask('chest', { i: Number(a) }); S.opening = false; if (!r) return; const l: pr.ChestLoot = r.loot, p: pr.Profile = S.me.p, n = p.chests.length;
    const row = (go: string, main: boolean) => `<div class="row">${go}${n ? btn('chest:0', `Suivant (${n})`, main ? 'blue' : 'sun') : btn('unbox', 'Fermer', main ? 'glass' : 'sun')}${n ? `<button class="btn glass" style="flex:none" data-a="unbox" aria-label="Fermer">${icon('close')}</button>` : ''}</div>`, won = (r.ach ?? []).map((a: string) => `<p class="new">${art('cup')} Succès : ${esc(a)}</p>`).join(''), soon = `<p class="mute">Balle Épique ou mieux garantie d’ici ${pl(l.left, 'coffre')}.</p>`;
    // toujours dans le même ordre : pièces, deux cartes, titre s'il y en a un, puis la balle
    const items: Item[] = [{ rar: 0, snd: 'coin', art: `<div class="pile">${art('coin')}</div>`, info: `<div class="gain"><span>${art('coin')}+${l.coins}</span>${l.gems ? `<span>${art('gem')}+${l.gems}</span>` : ''}</div>` },
      ...l.cards.map((k) => { const q = POWERS[k.id]; return { rar: q.rar, wow: precious(k.id), snd: 'loot' + q.rar, art: atout(k.id, 'xl', 'div', k.n || undefined), info: `${rarBadge(q.rar)}${k.isNew ? '<h2>Nouvelle carte !</h2>' : ''}<p class="new">${k.n ? `+${pl(k.n, 'carte', 'cartes')}, ${k.have} en réserve` : 'Réserve pleine'}${k.shards ? `, +${k.shards} éclats` : ''}</p><p>${q.desc}</p>` }; }),
      ...(l.title ? [{ rar: l.title.rar, snd: 'loot' + Math.max(2, l.title.rar), art: `<div class="ttl"><small>Titre</small>${titre(l.title.t, 'xl')}</div>`, info: `${rarBadge(l.title.rar)}<h2>Nouveau titre !</h2>${btn('weartitle:' + l.title.t, 'Équiper', 'sun sm')}` }] : [])];
    const b = BALL.get(l.ball); if (!b) { openLoot(l.type, items, null, won + soon + row('', false)); return; }
    const eq = p.ball === b.id && !p.skin, wear = eq ? '' : btn('wear:' + b.id, 'Équiper', l.isNew ? 'sun' : 'blue');
    openLoot(l.type, items, (from) => openChest(l, `${rarBadge(l.rar)}<h2>${b.name}</h2><p class="new">${l.isNew ? 'Elle rejoint ta collection' : 'Tu l’as déjà'}</p>${gives(b.id, p.balls[b.id]?.lvl ?? 1)}${won}${l.shards ? `<div class="gain"><span>${art('shard')}+${l.shards}</span></div>` : ''}${soon}${row(wear, l.isNew && !eq)}`, from), '');
  }, atout(a) { S.sheet = { k: 'atout', id: a }; render(true); }, unbox() { closeChest(); render(true); }, async wear(a) { if (await ask('equip', { k: 'ball', v: a })) { sfx('coin'); toast(`${BALL.get(a)!.name} est équipée.`); closeChest(); render(true); } },
  async weartitle(a) { const b = $('#unbox [data-a^=weartitle]') as HTMLButtonElement | null; if (b?.disabled) return; if (b) b.disabled = true; if (await ask('equip', { k: 'title', v: a })) { sfx('coin'); if (b) b.innerHTML = '<span>Équipé</span>'; } else if (b) b.disabled = false; },
  answer(a, b) { void ask('answer', { uid: a, ok: !!b }); }, async profile(a) { const d = await ask('profile', { uid: a }); if (d) { S.sheet = { k: 'profile', d }; render(true); } },
  pref(a, b) { (prefs as Any)[a] = val(b); savePrefs(); buzz(15); render(true); }, full() { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()); }, async notif(a, b) { const e = await notif.set(a, b === 'true'); if (e) toast(e, true); else { buzz(15); if (b === 'true' && a.length > 1) toast('Notifications activées.'); } render(true); chatRefresh(); if (isOpen()) act.dm('', ''); }, async logout() { await api('logout', { ep: await notif.endpoint() }); notif.badge(0, true); notif.clear(''); net.send('bye'); net.stop(); location.reload(); },
  watch(a) { S.sheet = null; void ask('watch', { uid: a }); }, unwatch() { S.sheet = null; net.send('unwatch'); toMenu(); },
  async card(a, b) {
    const s = a === 'slot' ? game.m?.slots[Number(b)] : null, uid = s ? s.uid : b; if (a === 'slot' && !s) return; const base = s ? { uid, name: s.name, avatar: s.avatar, ph: s.ph, title: s.title ?? '', pres: s.pres, lvl: s.pl ?? 1, gr: s.gr, st: s.st, rec: s.rec, ball: s.ball } : null;
    if (base && S.sheet?.k === 'card' && S.sheet.slot === b && $('#qs .mini')) { S.sheet = null; render(true); return; } // toucher la même photo referme la fiche
    const of = s ? { team: s.team, slot: b } : {};
    if (base) { S.sheet = { k: 'card', d: base, ...of }; render(true); } if (!uid) return; const d = await net.ask('card', { uid }); if (d.error) { if (!base) toast(d.error, true); return; } if (base && (S.sheet?.k !== 'card' || S.sheet.d.uid !== uid)) return; S.sheet = { k: 'card', d: base ? { ...d, gr: base.gr } : d, ...of }; render(true);
  }, async befriend(a) { const r = await ask('addFriend', { uid: a }); if (r) { toast(r.done ? `${r.name} est maintenant ton ami.` : `Demande envoyée à ${r.name}.`); if (S.sheet?.k === 'card') { S.sheet.d.rel = r.done ? 'ok' : 'wait'; render(true); } } },
  pret() { const e = $('#gob'); if (e) e.textContent = 'On attend les autres…'; net.send('go'); }, chat() { if (talkOpen()) closeTalk(); else openTalk(); }, tkclose() { closeTalk(); }, tkopt(a) { toggle(a as 'peek' | 'eyes'); }, say(a) { quick(Number(a)); }, pause() { if (reel?.on) return endReel(); S.sheet = S.sheet?.k === 'menu' ? null : { k: 'menu' }; render(true); }, askquit() { if (game.m?.phase === 'done') { S.sheet = null; return toMenu(); } if (game.me < 0) return act.unwatch('', ''); S.sheet = { k: 'quit' }; render(true); }, quit() { S.sheet = null; net.send('quit'); if (!S.room || S.room.mode !== 'tour') net.send('leave'); toMenu(); },
  /** Fin de partie : retour au menu principal. Une équipe ou un salon à plusieurs reste ouvert, à portée de main ; à deux, la revanche se propose depuis la liste d'amis. */
  menu() { stopFx(); if (S.room) { const n = S.room.seats.filter((s: Any) => s).length; if (n > 2 || (n > 1 && S.room.opts.comp)) S.aside = true; else { S.room = null; void ask('leave'); } } S.tab = 'play'; toMenu(); showPrize(); tellNews(); }, toroom() { stopFx(); S.aside = false; toMenu(); showPrize(); },
  tourgo() { net.send('tourgo'); S.room.tour.go = [...(S.room.tour.go ?? []), S.me.id]; render(true); },
  dm(a) { closeTalk(); openChat(a); if (S.sheet) { S.sheet = null; render(true); } }, dmclose() { closeChat(); }, news(a) { S.sheet = { k: 'news', all: a === 'all' }; render(true); },
};
document.addEventListener('click', (e) => {
  unlock(); const t = e.target as HTMLElement, pw = t.closest<HTMLElement>('[data-pw]'); if (pw) { game.usePower(Number(pw.dataset.pw)); return; }
  const el = t.closest<HTMLElement>('[data-a]'); if (!el || (el as HTMLButtonElement).disabled) return; if (el.classList.contains('sheet') && t.closest('[data-stop]')) return; const [k, ...r] = el.dataset.a!.split(':'); sfx('click'); (document.activeElement as HTMLElement | null)?.blur?.(); act[k]?.(r[0] ?? '', r.slice(1).join(':'));
});
document.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.dataset.vol) { (prefs as Any)[t.dataset.vol] = Number(t.value); savePrefs(); } }); document.addEventListener('change', (e) => { const v = (e.target as HTMLElement).dataset.vol; if (v) sfx(({ ball: 'shot', field: 'wall', ui: 'coin' } as Any)[v] ?? ''); });
/**
 * Clavier ouvert : la page se réduit exactement à la partie visible de l'écran (sur iPhone, le clavier recouvre la page et la fait glisser sous la barre d'état).
 * La barre du bas et les illustrations s'effacent, le champ reste sous les yeux.
 */
/** Clavier : attente de son ouverture, dernière hauteur visible connue, essais pour annuler le défilement de la page par l'iPhone. */
let kbWait = 0, kbH = 0, kbTry = 0;
function keyboard() {
  const v = visualViewport, a = document.activeElement as HTMLInputElement | null, h = document.documentElement; if (!v) return; const text = !!a && !a.closest('#dm') && a.tagName === 'INPUT' && !['range', 'file', 'checkbox'].includes(a.type), full = Math.max(innerHeight, game.fit()), open = full - v.height > 120, on = text && (open || performance.now() < kbWait);
  h.classList.toggle('kb', on); if (!on) return; if (open) kbH = v.height; const kh = Math.round(open ? v.height : kbH || full * 0.5), kt = Math.round(Math.max(0, v.offsetTop)); h.style.setProperty('--kh', kh + 'px'); h.style.setProperty('--kt', kt + 'px'); h.style.setProperty('--kb', Math.max(full, kt + kh) + 'px');
  if (kt > 0 && kbTry-- > 0) scrollTo(0, 0); const sc = a!.closest<HTMLElement>('.scroll,.sheet>div'); if (!sc) return; const r = a!.getBoundingClientRect(), q = sc.getBoundingClientRect(); if (r.bottom > q.bottom - 12 || r.top < q.top + 12) sc.scrollTop += (r.top + r.bottom) / 2 - (q.top + q.bottom) / 2;
}
for (const t of ['resize', 'scroll']) visualViewport?.addEventListener(t, keyboard); 
// Le champ est placé en haut dès le toucher, avant l'arrivée du clavier : l'iPhone n'a alors aucune raison de faire remonter la page.
document.addEventListener('focusin', (e) => { if ((e.target as HTMLElement).closest('#dm')) return; if (matchMedia('(pointer:coarse)').matches && (e.target as HTMLElement).tagName === 'INPUT') { kbWait = performance.now() + 900; kbTry = 4; keyboard(); setTimeout(keyboard, 950); } setTimeout(keyboard, 60); });
document.addEventListener('focusout', () => setTimeout(() => { keyboard(); if (S.pending) render(); if (!document.documentElement.classList.contains('kb')) scrollTo(0, 0); }, 50));
document.addEventListener('submit', async (e) => {
  e.preventDefault(); if ((e.target as HTMLElement).closest('#dm')) return; unlock(); const f = (e.target as HTMLElement).dataset.f!, v = (id: string) => ($('#' + id) as HTMLInputElement | null)?.value ?? ''; if (S.busy) return; S.busy = true;
  try {
    if (f === 'find') { S.fq = v('fq'); const r = await ask('find', { q: S.fq }); if (r) { S.found = r; (document.activeElement as HTMLElement)?.blur(); render(true); } return; }
    if (f === 'join') { if (await ask('join', { code: v('jc') })) { S.sheet = null; render(true); } return; } if (f === 'addFriend') { const r = await ask('addFriend', { code: v('fc') }); if (r) { ($('#fc') as HTMLInputElement).value = ''; toast(r.done ? `${r.name} est maintenant ton ami.` : `Demande envoyée à ${r.name}.`); (document.activeElement as HTMLElement)?.blur(); render(true); } return; }
    if (f === 'key') { void enter(); return; }
    const r = await api(f, { name: v('name'), pw: v('pw'), rec: v('rec') }); if (r.error) { toast(r.error, true); return; } if (r.recovery) { S.rec = r.recovery; S.authStep = 'key'; render(true); } else void enter();
  } finally { S.busy = false; }
});
/** Notification touchée : on arrive droit sur la conversation, l'invitation ou la demande. */
function reach(g: string) {
  const [k, a] = [g[0], g.slice(2)]; if (k === 'm') { act.dm(a, ''); notif.clear('m:' + a); return; }
  if (k === 'f') { notif.clear('f'); closeChat(); if (!game.m && !S.room) act.tab('friends', ''); return; }
  if (k !== 'i') return; notif.clear('i'); closeChat(); $('#toasts').innerHTML = ''; if (S.room?.code === a) return; if (game.m && game.me < 0) act.unwatch('', ''); void ask('join', { code: a, inv: true }).then((r) => { if (r) { S.sheet = null; render(true); } });
}
async function enter() { net.start(); }
addEventListener('pointerdown', unlock, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { net.away(document.hidden); if (document.hidden) suspend(); else { unlock(); net.wake(); if (S.me) notif.badge(unread(), true); } }); addEventListener('pageshow', () => net.wake()); addEventListener('online', () => net.wake()); setInterval(() => net.beat(), 1000);
let evId: string | undefined, ligOn: boolean | undefined; setInterval(() => {
  const lg = ligOpen(net.now()); if (lg !== ligOn) { ligOn = lg; if (S.sheet?.k === 'mode' && S.sheet.mode === 'lig') S.sheet = null; if (S.me && !game.m) render(); }
   for (const e of document.querySelectorAll<HTMLElement>('[data-cd]')) { const l = Number(e.dataset.cd) - net.now(), t = 'ms' in e.dataset ? ms(l) : 'short' in e.dataset ? left(l) : cd(l); if (e.textContent !== t) e.textContent = t; } const id = ev()?.id; if (id !== evId) { evId = id; if (S.sheet?.k === 'event' && !id) S.sheet = null; if (S.me) render(); } }, 1000);
// L'application se ferme : on prévient le serveur tout de suite pour que les amis voient le bon statut.
addEventListener('pagehide', () => net.send('bye'));
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (!(e.target as HTMLElement).closest?.('.scroll,.sheet>div,.strip,.bracket,.board,.ml,.qk,input')) e.preventDefault(); }, { passive: false });
$('[data-a=chat]').innerHTML = icon('chat'); $('[data-a=pause]').innerHTML = icon('menu');
// Jouer referme la fiche ouverte pendant la partie.
$('#fg').addEventListener('pointerdown', () => { if ($('#qs .mini')) { S.sheet = null; render(true); } });
// Accès de test (lecture seule) pour les scénarios automatisés.
(window as Any).__ppl = { playing, game, net, S, api };
if ('serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js').catch(() => {});
document.body.insertAdjacentHTML('afterbegin', DEFS); $('#world').innerHTML = world(); snowfall(() => !game.m && fest());
initChat({ friends: () => S.fr.list, me: () => S.me?.id ?? '', full: () => game.fit(), changed: () => { notif.badge(unread()); render(); }, toast: (h, u) => { if (game.m && game.me < 0) return; /* rien de privé à l'écran pendant qu'on observe */ document.querySelectorAll('.toast.dmt').forEach((e) => e.remove()); toast('', false, h, 4200); const t = $('#toasts').lastElementChild as HTMLElement; t.classList.add('dmt'); t.dataset.a = 'dm:' + u; } });
initTalk({ me: () => (S.me ? { id: S.me.id, name: S.me.name } : null), color: (t) => TEAM[t % 4], full: () => game.fit(), hud: () => Math.round($('#hudtop')?.getBoundingClientRect().bottom ?? 0), team: () => (game.m && game.me >= 0 ? game.m.slots[game.me].team : -1), dms: () => (game.me < 0 || !S.fr.list.length ? null : unread()), changed: () => { if (S.me) dot(); } });
notif.init((g) => { if (S.me && net.up) reach(g); else S.go = g; });
render(true); void document.fonts.ready.then(() => render()); if (!leaving) void api('session').then((r) => { S.auth = !!r.ok; applyEvents(r.events); if (r.now) net.skew(r.now); if (r.ok) net.start(); else { S.authStep = localStorage.getItem('ppl.known') ? 'login' : 'signup'; render(true); if (r.error) { toast(r.error, true); setTimeout(() => location.reload(), 6000); } } });
export {};
