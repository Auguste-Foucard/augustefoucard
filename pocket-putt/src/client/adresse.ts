/**
 * Adresse du jeu : augustefoucard.fr. L'ancienne adresse d'essai (pages.dev) y renvoie en emportant la connexion du joueur.
 * À importer en premier : la clé doit être rangée avant que le réseau ne la lise. Une appli déjà installée depuis l'ancienne adresse continue sur place.
 */
const OLD = /^https:\/\/[a-z0-9-]+\.augustefoucard\.pages\.dev$/, NEW = 'https://augustefoucard.fr', BEFORE = 'https://claude-determined-brahmagupt.augustefoucard.pages.dev', KEYS = ['ppl.tk', 'ppl.tuto', 'ppl.prefs', 'ppl.known', 'ppl.talk'];
const old = OLD.test(location.origin), app = (navigator as { standalone?: boolean }).standalone === true || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches;
/** Adresse à partager : toujours celle du site. */
export const home = (old ? NEW : location.origin) + location.pathname;
/** Vrai pendant le renvoi : la page ne démarre pas. */
export let leaving = old && !app;
// Le site n'a pas pu reprendre la connexion de ce joueur : il reste ici, connecté, comme avant.
if (old && /[?&]reste=1/.test(location.search)) { localStorage.setItem('ppl.reste', '1'); history.replaceState(null, '', location.pathname + location.search.replace(/[?&]reste=1/, '').replace(/^&/, '?') + location.hash); }
if (old && localStorage.getItem('ppl.reste')) leaving = false;
if (leaving) {
  const o = Object.fromEntries(KEYS.map((k) => [k, localStorage.getItem(k)]).filter(([, v]) => v)), a = document.createElement('a');
  a.referrerPolicy = 'origin'; a.href = home + location.search + (location.hash || '#') + '&suite=' + encodeURIComponent(JSON.stringify(o)); document.body.append(a); a.click(); // l'origine est transmise pour que le site reconnaisse l'ancienne adresse ; ce qui suit # n'est jamais envoyé à un serveur
}
const m = /&suite=([^&]*)/.exec(location.hash);
if (m && !leaving) {
  history.replaceState(null, '', location.pathname + location.search + location.hash.replace(m[0], '').replace(/^#$/, ''));
  let from = '', o: Record<string, unknown> = {}; try { from = new URL(document.referrer).origin; } catch { /* aucune provenance */ } try { o = JSON.parse(decodeURIComponent(m[1])); } catch { /* lien abîmé */ }
  if (!localStorage.getItem('ppl.tk') && o['ppl.tk']) {
    let kept = false; if (OLD.test(from)) try { for (const k of KEYS) { const v = o[k]; if (typeof v === 'string' && (k !== 'ppl.tk' || /^[0-9a-f]{64}$/.test(v))) localStorage.setItem(k, v); } kept = !!localStorage.getItem('ppl.tk'); } catch { /* stockage refusé */ }
    if (!kept) { leaving = true; location.replace(BEFORE + location.pathname + (location.search ? location.search + '&' : '?') + 'reste=1' + location.hash); }
  }
}
