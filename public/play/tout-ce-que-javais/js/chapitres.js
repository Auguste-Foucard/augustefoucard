// TOUT CE QUE J'AVAIS — le scénario des tableaux, chapitre par chapitre.
// Chaque image est un identifiant du catalogue (ou une image provisoire de art/provisoires.json).
import { Tableau } from './scenes/tableau.js';
import { W, H, U, clamp, glow } from './game.js';

const T = (ids, script, opts = {}) => new Tableau(script, { ids, ...opts });

export const TABLEAUX = {
  // ================= CHAPITRE 1 — TOI =================
  cafe: T(['s02.plaque', 'prov.elle.amusee', 'prov.elle.rire', 'prov.elle.curieuse', 'prov.lui.timide', 'prov.verres'], async (t, g) => {
    t.amb({ city: 0.35, murmur: 0.7 });
    t.music('rencontre', { set: { warmth: 0.4, intensity: 0.3 }, flag: 'her' });
    g.grade.warm = 0.08;
    await t.show('s02.plaque', { kb: { z: 0.05, dur: 50 } });
    await t.say('Elle a accepté un vin chaud. « Pour la photo ratée. »', { at: 'left', dur: 3.8 });
    await t.inset('prov.elle.curieuse');
    await t.say('Tu photographies toujours les inconnues ?', { who: 'her', at: 'right' });
    await t.say('Seulement celles qui regardent les guirlandes comme ça.', { who: 'him', at: 'left', dur: 3.8 });
    await t.inset('prov.elle.amusee');
    await t.say('Elle le regarde un long moment, un sourcil levé.', { at: 'left', dur: 3 });
    await t.hold({ at: [0.42, 0.33], dur: 3.2, label: 'soutenir son regard', onP: (p) => (g.music.p.intensity = 0.3 + 0.4 * p) });
    await t.inset('prov.elle.rire');
    await t.say('C’est elle qui baisse les yeux la première. En riant.', { at: 'left', dur: 3.8 });
    await t.say('Elle lui parle de son travail, de sa sœur, de Montmartre où elle a grandi.', { at: 'left', dur: 4.2 });
    await t.inset('prov.lui.timide', { side: 'left' });
    await t.say('Il écoute. Il voudrait que le café ne ferme jamais.', { at: 'right', dur: 4 });
    await t.show('prov.verres');
    await t.inset(null);
    await t.drag({ dir: 'right', dist: 0.22, at: [0.3, 0.6], label: 'rapprocher les verres' });
    g.sfx.clink();
    await t.say('À la photo ratée.', { who: 'her', at: 'bottom', dur: 3 });
  }),

  messages: T(['s06.plaque', 'prov.lui.timide'], async (t, g) => {
    t.amb({ city: 0.15, hush: 1 });
    t.music('rencontre', { set: { warmth: 0.3, intensity: 0.25 } });
    g.grade.dark = 0.15;
    await t.show('s06.plaque', { kb: { z: 0.04, dur: 40 } });
    await t.say('Le soir même. Il n’ose pas écrire le premier.', { at: 'top', dur: 3.5 });
    await t.wait(1.5);
    g.haptic(25); g.sfx.blip(g.ctx.currentTime, 1400, 0.08, 0.12);
    await t.say('« Merci pour le vin chaud. Tu m’enverras la photo ? »', { who: 'her', at: 'center', dur: 4 });
    const i = await t.choose(['« Je te l’envoie. Tu riais, dessus. »', '« Seulement si tu acceptes un deuxième vin chaud. »', '« Elle est floue. Il faudra recommencer. »'], { title: 'Il répond :' });
    await t.closePage();
    await t.wait(1.2); g.haptic(25);
    await t.say(['« Je ris souvent, tu verras. »', '« Samedi ? »', '« Tu es nul en photo. Samedi ? »'][i], { who: 'her', at: 'center', dur: 3.5 });
    await t.say('« Je te montrerai mon Montmartre. »', { who: 'her', at: 'center', dur: 3.5 });
    await t.inset('prov.lui.timide', { side: 'right' });
    await t.say('Il relit le message dix fois.', { at: 'left', dur: 3.5 });
    await t.inset(null);
  }, { weather: 'snow' }),

  promenade: T(['s09.plaque'], async (t, g) => {
    t.amb({ city: 0.4, murmur: 0.3 });
    t.music('rencontre', { set: { intensity: 0.45, warmth: 0.6 } });
    await t.show('s09.plaque', { kb: { z: 0.05, dur: 50 } });
    await t.say('Samedi. Elle marche vite ; il la suit, l’appareil à la main.', { at: 'left', dur: 4 });
    await t.say('Ici, j’ai appris à faire du vélo. Là, mon premier baiser. Raté.', { who: 'her', at: 'left', dur: 4.2 });
    await t.hold({ dur: 5, label: 'marcher avec elle', onP: (p) => (g.music.p.intensity = 0.45 + 0.35 * p) });
    await t.say('Il connaît toutes ces rues. Avec elle, il ne les reconnaît pas.', { at: 'left', dur: 4 });
    await t.photo({ at: [0.32, 0.3], tag: 'montmartre' });
    await t.say('Elle a remarqué. Elle ne dit rien. Elle sourit.', { at: 'left', dur: 3.5 });
  }, { weather: 'snow' }),

  // ================= CHAPITRE 2 — JE NE SUIS PAS PRÊTE =================
  metro: T(['prov.metro', 'prov.elle.serieuse', 'prov.mains.2', 'prov.mains.5', 'prov.lui.espoir'], async (t, g) => {
    t.amb({ city: 0.25, wind: 0.25 });
    t.music('rencontre', { set: { intensity: 0.25, warmth: 0.2 } });
    t.blur = 0.55; await t.show('prov.metro', { cover: true });
    await t.say('Quelques semaines plus tard.', { at: 'top', dur: 2.8 });
    await t.say('Ils se voient souvent. Ils n’ont jamais dit ce qu’ils étaient.', { at: 'top', dur: 4 });
    await t.say('La ligne 2, au-dessus de Paris. Elle regarde ses mains.', { at: 'top', dur: 3.5 });
    await t.inset('prov.elle.serieuse');
    await t.say('Je suis bien avec toi. Vraiment.', { who: 'her', at: 'left', dur: 3.5 });
    await t.say('Tu es quelqu’un de bien.', { who: 'her', at: 'left' });
    t.music('attente', { set: { fragility: 0.4 } });
    await t.say('Mais je ne suis pas prête.', { who: 'her', at: 'left', dur: 4 });
    await t.inset('prov.mains.2', { side: 'left' });
    await t.hold({ dur: 3.5, label: 'rester près d’elle' });
    await t.inset('prov.mains.5', { side: 'left' });
    await t.say('Sa main s’est posée sur la sienne. Une seconde.', { at: 'right' });
    await t.inset(null);
    await t.say('Il ne dit rien. Il dessine sur la vitre embuée.', { at: 'top', wait: false });
    await t.dessiner({ mode: 'fog', need: 1.1, label: 'dessiner sur la buée' });
    await t.inset('prov.lui.espoir');
    await t.say('Il a décidé d’y croire quand même.', { at: 'left', dur: 4 });
    await t.inset(null); await t.wait(1);
  }, { weather: null }),

  chambre2: T(['s06.plaque'], async (t, g) => {
    t.amb({ city: 0.15, hush: 1 });
    t.music('attente', { set: { fragility: 0.3 } });
    g.grade.dark = 0.12;
    await t.show('s06.plaque', { kb: { z: 0.04, dur: 30 } });
    await t.say('Chez lui. Le carnet attend sur le rebord de la fenêtre.', { at: 'top' });
    await t.tap({ at: [0.36, 0.8], label: 'ouvrir le carnet' });
    await t.ecrire(['Ce n’est pas grave.', 'J’attendrai.'], { gauche: '<p class="ecrit">Elle n’est pas prête.</p>' });
  }, { weather: 'snow' }),

  // ================= CHAPITRE 3 — JE TE DONNERAI LE MONDE =================
  billard: T(['s08.plaque', 'prov.elle.rire'], async (t, g) => {
    t.amb({ city: 0.2, murmur: 0.6 });
    t.music('amour', { set: { intensity: 0.5, warmth: 0.8 } });
    await t.show('s08.plaque', { kb: { z: 0.04, dur: 40 } });
    await t.say('Elle joue comme elle vit : sans hésiter.', { at: 'right' });
    await t.drag({ dir: 'down', dist: 0.18, at: [0.4, 0.65], label: 'tirer la queue de billard' });
    g.sfx.clack(); await t.wait(0.25); g.sfx.clack(0.6); g.haptic(16);
    await t.inset('prov.elle.rire');
    await t.say('À toi !', { who: 'her', at: 'right' });
    await t.say('Il ne joue pas. Il la regarde.', { at: 'right' });
    await t.inset(null);
    await t.photo({ at: [0.33, 0.36], tag: 'billard' });
  }),

  vitrine: T(['prov.nuit'], async (t, g) => {
    t.amb({ city: 0.5, murmur: 0.4 });
    t.music('amour', { set: { intensity: 0.45 } });
    t.blur = 0.85; await t.show('prov.nuit', { cover: true });
    await t.say('Une petite boutique, rue des Abbesses.', { at: 'top' });
    const i = await t.choose(['une boule à neige, avec un tout petit Paris dedans', 'un vieux recueil de poèmes à couverture de toile', 'une écharpe rouge, pour le froid'], { title: 'Pour elle :' });
    g.save.cadeau = i; g.persist();
    await t.closePage();
    await t.say('Il sait déjà comment elle va sourire.', { at: 'center' });
  }, { weather: 'snow' }),

  emballer: T(['s06.plaque'], async (t, g) => {
    t.amb({ hush: 1, city: 0.1 });
    t.music('amour', { set: { intensity: 0.35, warmth: 0.5 } });
    g.grade.warm = 0.15;
    t.blur = 0.85; await t.show('s06.plaque', { fade: 1 });
    let folds = 0, ribbon = 0;
    t.extra = (gg) => {
      const s = 1 - folds * 0.14, w = W * 0.5 * s, h = H * 0.56 * s, x = W / 2 - w / 2, y = H * 0.47 - h / 2;
      gg.save(); gg.fillStyle = 'rgba(40,30,40,0.25)'; gg.fillRect(x + 16 * U, y + 22 * U, w, h);
      gg.fillStyle = '#c7a27a'; gg.fillRect(x, y, w, h);
      gg.strokeStyle = 'rgba(90,60,40,0.35)'; gg.lineWidth = 2 * U;
      for (let k = 1; k <= folds; k++) { gg.beginPath(); gg.moveTo(x + (w * k) / (folds + 1), y); gg.lineTo(x + (w * k) / (folds + 1), y + h); gg.stroke(); }
      if (ribbon > 0) { gg.strokeStyle = `rgba(160,40,52,${ribbon})`; gg.lineWidth = 14 * U; gg.beginPath(); gg.moveTo(x + w / 2, y); gg.lineTo(x + w / 2, y + h); gg.moveTo(x, y + h / 2); gg.lineTo(x + w, y + h / 2); gg.stroke(); }
      gg.restore();
    };
    await t.say('Le soir, il emballe le cadeau. Lentement.', { at: 'top' });
    for (let k = 0; k < 4; k++) { await t.drag({ dir: k % 2 ? 'left' : 'right', dist: 0.2, label: 'plier le papier' }); folds++; g.sfx.paper(0.1, 0.35); g.haptic(8); }
    await t.dessiner({ mode: 'ink', need: 0.6, onStroke: (p) => (ribbon = p), label: 'dessiner le nœud du ruban' });
    await t.say('Pour toi.', { who: 'him', at: 'center', dur: 3 });
    t.ink = null;
  }),

  illuminations: T(['s13.plaque', 'prov.mains.4', 'prov.elle.tendre'], async (t, g) => {
    t.amb({ city: 0.5, murmur: 0.5, wind: 0.2 });
    t.music('amour', { set: { intensity: 0.7, warmth: 1 } });
    await t.show('s13.plaque', { kb: { z: 0.06, dur: 40 } });
    await t.say('Sous les illuminations, elle se blottit contre lui.', { at: 'top' });
    await t.say('J’ai froid aux mains.', { who: 'her', at: 'right' });
    await t.show('prov.mains.4');
    let breath = 0;
    t.extra = (gg) => { if (breath <= 0) return; const [x, y] = t.rel(0.5, 0.45); for (let k = 0; k < 5; k++) glow(gg, x + Math.sin(g.time * 2 + k) * 60 * U, y - k * 40 * U, (90 + k * 30) * U, '255,250,245', 0.12 * breath); };
    await t.hold({ dur: 4, onP: (p) => (breath = p), label: 'souffler sur ses mains' });
    t.extra = null;
    await t.inset('prov.elle.tendre');
    await t.say('Elle a cessé d’avoir froid.', { at: 'left' });
    await t.inset(null);
  }, { weather: 'snow' }),

  cinema: T(['prov.elle.emerveillee', 'prov.elle.tendre'], async (t, g) => {
    t.amb({ hush: 0.6 });
    t.music('amour', { set: { intensity: 0.25 } });
    g.grade.dark = 0.55;
    await t.show('prov.elle.emerveillee');
    t.flicker = 0.35;
    await t.say('Une vieille salle, rue Champollion. Elle regarde le film.', { at: 'top' });
    await t.hold({ dur: 5, label: 'la regarder, elle', onP: (p) => { g.grade.dark = 0.55 - 0.4 * p; g.grade.warm = 0.2 * p; g.music.p.intensity = 0.25 + 0.4 * p; } });
    await t.inset('prov.elle.tendre');
    await t.say('Tu as manqué la fin.', { who: 'her', at: 'right' });
    await t.say('Je la connais.', { who: 'him', at: 'left' });
    t.flicker = 0; await t.inset(null);
  }),

  chezelle: T(['s16.plaque', 's16.dorment~baiser'], async (t, g) => {
    t.amb({ hush: 1, city: 0.1 });
    t.music('amour', { set: { intensity: 0.45, warmth: 0.9 } });
    await t.show('s16.plaque', { kb: { z: 0.05, dur: 30 } });
    await t.say('Chez elle. Ses livres, ses photos : toute une vie avant lui.', { at: 'left', dur: 4 });
    await t.show('s16.dorment~baiser');
    await t.hold({ dur: 4, label: 'un baiser sur son front', onP: (p) => { t.cam.z = 1 + 0.08 * p; } });
    g.haptic(12);
    await t.say('Elle s’est endormie. Il n’ose plus bouger.', { at: 'right', dur: 4 });
  }),

  // ================= CHAPITRE 4 — ENCORE UN PEU =================
  chambre4: T(['s06.plaque'], async (t, g) => {
    t.amb({ hush: 1, city: 0.08 });
    t.music('sacrifices', { set: { strip: 0, pain: 0.1, intensity: 0.5 } });
    g.grade.dark = 0.4; g.grade.cold = 0.1;
    await t.show('s06.plaque');
    await t.say('Trois heures du matin. Il prépare la surprise de samedi.', { at: 'top' });
    const objets = [
      [[0.36, 0.8], 0.17, 'Ses dessins. Il les reprendra plus tard.'],
      [[0.7, 0.66], 0.08, 'Son sommeil.'],
      [[0.04, 0.74], 0.08, 'Ses soirées avec ses amis.'],
      [[0.86, 0.88], 0.12, 'Son repos.'],
    ];
    for (let i = 0; i < objets.length; i++) {
      const [at, r, txt] = objets[i];
      await t.tap({ at, r: 0.12, label: i === 0 ? 'donner ses dessins' : 'donner' });
      t.dim(at[0], at[1], r * 1.4);
      g.music.p.strip = (i + 1) / objets.length; g.music.p.pain = 0.15 + 0.2 * i;
      g.sfx.paper(0.05, 0.2);
      await t.say(txt, { at: 'center', dur: 2.6 });
    }
    await t.say('Il donne ce qu’il a. Il croit que c’est ça, aimer.', { at: 'bottom', dur: 4 });
  }),

  agenda: T(['s06.plaque'], async (t, g) => {
    t.amb({ hush: 1 });
    g.grade.dark = 0.35;
    t.blur = 0.85; await t.show('s06.plaque', { fade: 1 });
    t.music('sacrifices', { set: { pain: 0.6 } });
    t.onCarte = (n) => (g.music.p.strip = Math.min(1, 0.4 + n * 0.15));
    await t.say('Sa semaine. Elle a dit : peut-être jeudi.', { at: 'top', wait: false });
    await t.cartes(['Dessiner', 'Léo et Sam', 'Dormir', 'L’exposition', 'Appeler maman', 'Guitare', 'Le dossier à rendre'], { need: 5, title: 'Pour lui faire de la place, écarter des cartes' });
    await t.closePage();
    await t.say('Jeudi, elle n’a pas pu.', { at: 'center', dur: 3.5 });
  }),

  bijou: T(['prov.nuit'], async (t, g) => {
    t.amb({ city: 0.4, murmur: 0.2 });
    t.music('sacrifices', { set: { pain: 0.7 } });
    t.blur = 0.9; await t.show('prov.nuit', { cover: true }); g.grade.desat = 0.2;
    await t.say('Dans la vitrine, un fin bracelet doré.', { at: 'top' });
    await t.say('Trop cher. Bien trop cher.', { at: 'center', dur: 2.5 });
    await t.hold({ dur: 4.5, decay: 0.15, label: 'le prendre quand même' });
    g.haptic(10);
    await t.say('Pour qu’elle voie combien il l’aime.', { at: 'center', dur: 3.5 });
  }, { weather: 'snow' }),

  diner: T(['prov.elle.distraite', 'prov.lui.inquiet'], async (t, g) => {
    t.amb({ murmur: 0.6, city: 0.1 });
    t.music('sacrifices', { set: { pain: 0.9, strip: 0.8 } });
    await t.show('prov.elle.distraite', { side: 'left' });
    await t.say('Le restaurant qu’elle aimait. Son téléphone vibre.', { at: 'right' });
    await t.say('Excuse-moi. C’est le travail.', { who: 'her', at: 'right' });
    await t.show('prov.lui.inquiet', { side: 'right' });
    await t.say('Il règle l’addition. Seul à table, un instant.', { at: 'left', dur: 4 });
  }),

  // ================= CHAPITRE 5 — CHOISIS-MOI =================
  telephone: T(['prov.lui.attente'], async (t, g) => {
    t.amb({ hush: 1, city: 0.05 });
    t.music('attente', { set: { fragility: 0.3 } });
    g.grade.dark = 0.2;
    await t.show('prov.lui.attente');
    await t.say('Elle n’a pas répondu.', { at: 'left' });
    let looks = 0, glowA = 0;
    t.extra = (gg) => { if (glowA > 0) { const [x, y] = t.rel(0.85, 0.72); glow(gg, x, y, 260 * U, '170,200,255', glowA); glowA *= 0.97; } };
    for (;;) {
      const r = await Promise.race([t.tap({ at: [0.85, 0.72], r: 0.2, hint: looks === 0, label: 'regarder le téléphone' }).then(() => 'tap'), t.wait(looks >= 2 ? 9 : 600).then(() => 'idle')]);
      if (r === 'idle') break;
      looks++; glowA = 0.5; g.haptic(4);
      g.grade.dark = Math.min(0.6, 0.2 + looks * 0.07); g.music.p.fragility = Math.min(1, 0.3 + looks * 0.12);
      await t.say(['Rien.', 'Toujours rien.', 'Elle est « en ligne ».', 'Rien.', 'Il relit leurs derniers messages.'][Math.min(4, looks - 1)], { at: 'left', dur: 2 });
      if (looks >= 7) break;
    }
    t.gesture = null; t.hintEl && t.hintEl.remove();
    await t.wait(1); g.haptic(30); glowA = 0.6;
    await t.say('« Désolée, journée chargée. Demain ? »', { who: 'her', at: 'right', dur: 4 });
    t.extra = null;
  }),

  clichy: T(['s19.plaque', 's19.etreinte', 'prov.elle.distraite'], async (t, g) => {
    t.amb({ city: 0.6, rain: 0.6, murmur: 0.3 });
    t.music('attente', { set: { fragility: 0.5 } });
    t.blur = 0.75; await t.show('s19.plaque');
    await t.say('Place de Clichy. Elle a dit 19 h.', { at: 'top' });
    for (const h of ['19 h 10.', '19 h 25.', '19 h 40.']) { await t.wait(2.2); await t.say(h, { at: 'center', dur: 1.6 }); }
    t.blur = 0;
    await t.show('s19.etreinte');
    await t.say('Elle arrive enfin.', { at: 'left' });
    await t.hold({ dur: 6, label: 'la serrer contre lui', decay: 0.1, onP: (p) => { if (p > 0.6 && !t.insetImg) t.inset('prov.elle.distraite'); } });
    await t.say('Plus il la serre, plus ses yeux à elle regardent ailleurs.', { at: 'left', dur: 4 });
    await t.inset(null);
  }, { weather: 'rain' }),

  vitre: T(['prov.elle.rire', 'prov.lui.jalousie'], async (t, g) => {
    t.amb({ city: 0.5, rain: 0.3, murmur: 0.5 });
    t.music('attente', { set: { fragility: 0.6 } });
    await t.show('prov.elle.rire');
    await t.say('Par la vitre d’un café. Elle rit avec des amis.', { at: 'top', wait: false });
    await t.dessiner({ mode: 'fog', need: 1.3, label: 'essuyer la buée' });
    await t.inset('prov.lui.jalousie', { side: 'left' });
    await t.say('Un rire qu’il ne lui connaissait pas.', { at: 'right', dur: 4 });
    await t.say('Il ne sait pas pourquoi ça fait si mal.', { at: 'right', dur: 4 });
    t.fog = null; await t.inset(null);
  }, { weather: 'rain' }),

  canape: T(['s16.plaque', 'prov.mains.5'], async (t, g) => {
    t.amb({ hush: 1, rain: 0.3 });
    t.music('attente', { set: { fragility: 0.7 } });
    g.grade.desat = 0.35; g.grade.cold = 0.15;
    await t.show('s16.plaque');
    await t.say('Le même canapé. Il lui prend la main.', { at: 'left' });
    await t.hold({ dur: 6, decay: 0.05, label: 'garder sa main' });
    await t.say('Tu me serres trop fort.', { who: 'her', at: 'right', dur: 3.5 });
    await t.show('prov.mains.5');
    await t.say('Plus il essaie de la retenir, plus elle s’éloigne.', { at: 'bottom', dur: 4 });
  }),

  // ================= CHAPITRE 6 — JE NE PEUX PAS =================
  marches6: T(['s04.plaque'], async (t, g) => {
    t.amb({ wind: 0.5, city: 0.2 });
    t.music('rupture', { set: { dissolve: 0, intensity: 0.5 } });
    g.grade.cold = 0.3; g.grade.desat = 0.45;
    await t.show('s04.plaque', { kb: { z: 0.04, dur: 30 } });
    await t.say('Les marches de Montmartre. Il fait plus froid que la première fois.', { at: 'top', dur: 4 });
  }),

  rupture: T(['prov.elle.larmes', 'prov.lui.chagrin', 'prov.elle.resignation', 'prov.lui.larmes'], async (t, g) => {
    t.amb({ wind: 0.4 });
    t.music('rupture');
    g.grade.cold = 0.25; g.grade.desat = 0.3;
    await t.show('prov.elle.larmes', { side: 'left' });
    await t.say('Je ne peux pas.', { who: 'her', at: 'right', dur: 4 });
    await t.show('prov.lui.chagrin', { side: 'right' });
    await t.say('Il le savait. Depuis longtemps, peut-être.', { at: 'left', dur: 4 });
    await t.show('prov.elle.resignation', { side: 'left' });
    await t.say('Tu mérites quelqu’un qui te choisisse.', { who: 'her', at: 'right', dur: 4.5 });
    await t.show('prov.lui.larmes', { side: 'right' });
    await t.wait(3);
  }),

  // ================= CHAPITRE 7 — PARTOUT, SAUF ICI =================
  chambre7: T(['s06.plaque'], async (t, g) => {
    t.amb({ rain: 0.5, hush: 1 }, 0.5);
    t.music('solitude', { set: { fragility: 0.2, dissolve: 0 } });
    g.grade.cold = 0.35; g.grade.desat = 0.55; g.grade.dark = 0.1;
    await t.show('s06.plaque', { kb: { z: 0.03, dur: 30 } });
    await t.say('Le café a refroidi depuis longtemps.', { at: 'top', dur: 4 });
    await t.say('Paris est toujours aussi beau. C’est presque pire.', { at: 'bottom', dur: 4 });
  }, { weather: 'rain' }),

  montmartre7: T(['s01.plaque', 's01.elle.arret'], async (t, g) => {
    t.amb({ city: 0.4, murmur: 0.3, rain: 0.3 }, 0.55);
    t.music('solitude');
    g.grade.cold = 0.4; g.grade.desat = 0.7;
    await t.show('s01.plaque');
    await t.say('La rue où il l’a vue pour la première fois.', { at: 'top' });
    let shown = false;
    await t.hold({ at: [0.68, 0.4], dur: 3, label: 'là où elle se tenait', onP: (p) => { g.grade.desat = 0.7 - 0.6 * p; g.grade.cold = 0.4 - 0.35 * p; if (p > 0.2 && !shown) { shown = true; t.ghost('s01.elle.arret', 0.6); g.music.cue('echo', { love: true }); } } });
    await t.wait(2);
    t.ghosts.forEach((x) => (x.target = 0)); t.grade({ desat: 0.7, cold: 0.4 }, 2.5);
    await t.say('Les couleurs reviennent. Puis repartent.', { at: 'bottom', dur: 3.5 });
  }, { weather: 'rain' }),

  billard7: T(['s08.plaque'], async (t, g) => {
    t.amb({ murmur: 0.3 }, 0.6);
    t.music('solitude');
    g.grade.cold = 0.3; g.grade.desat = 0.75;
    t.blur = 0.8; await t.show('s08.plaque');
    await t.say('La salle de billard. Leur table est prise.', { at: 'right' });
    await t.hold({ dur: 3, label: 'se souvenir', onP: (p) => { t.blur = 0.8 * (1 - p); g.grade.desat = 0.75 - 0.65 * p; } });
    g.music.cue('echo', { love: true });
    await t.wait(2.5);
    t.grade({ desat: 0.75 }, 2); t.blur = 0.8;
    await t.say('On ne peut pas les garder.', { at: 'right', dur: 3 });
  }),

  clichy7: T(['s19.plaque'], async (t, g) => {
    t.amb({ city: 0.6, rain: 0.7, murmur: 0.4 }, 0.6);
    t.music('solitude');
    g.grade.cold = 0.4; g.grade.desat = 0.8;
    t.blur = 0.9; await t.show('s19.plaque', { kb: { z: 0.04, dur: 20 } });
    await t.say('Place de Clichy. D’autres couples rient sous les parapluies.', { at: 'top', dur: 4.5 });
  }, { weather: 'rain' }),

  album: T(['s06.plaque', 's22.photo.montmartre', 's22.photo.billard', 's22.photo.noel', 's22.photo.toits', 's08.souvenirs', 's22.photo.eiffel1', 'prov.lui.rire'], async (t, g) => {
    t.amb({ hush: 1, rain: 0.3 }, 0.5);
    t.music('solitude', { set: { fragility: 0.15 } });
    g.grade.cold = 0.2;
    t.blur = 0.85; await t.show('s06.plaque', { fade: 1 }); g.grade.desat = 0.5;
    await t.say('L’album. Il l’ouvre quand même.', { at: 'top', wait: false });
    const imgs = [];
    for (const [id, cap] of [['s22.photo.montmartre', 'Montmartre'], ['s22.photo.billard', 'Le billard'], ['s22.photo.noel', 'Le quai, à Noël'], ['s08.souvenirs', 'Leur table'], ['s22.photo.toits', 'Sur les toits'], ['s22.photo.eiffel1', 'La tour'], ['prov.lui.rire', 'La seule photo de lui. C’est elle qui l’a prise.']]) {
      const im = await t.img(id); if (im) imgs.push({ src: im.c.toDataURL('image/jpeg', 0.82), cap });
    }
    for (const p of g.photos.slice(-6)) imgs.unshift({ src: p.src, cap: 'Une photo de toi' });
    await t.album(imgs);
    await t.say('Presque toutes les photos sont d’elle.', { at: 'center', dur: 4 });
  }),

  reves: T(['s06.plaque'], async (t, g) => {
    t.amb({ hush: 1, rain: 0.2 }, 0.5);
    g.grade.cold = 0.3; g.grade.desat = 0.5;
    t.blur = 0.85; await t.show('s06.plaque', { fade: 1 });
    t.music('solitude');
    await t.say('Le carnet. Tout ce qu’il rêvait encore de vivre avec elle.', { at: 'top', wait: false });
    const d = (s) => `<p class="ecrit">${s}</p>`;
    await t.carnet([
      [d('Noël chez ses parents.'), d('Elle me présente à sa mère. Tout le monde rit.')],
      [d('La mer, en hiver.'), d('Elle court devant moi, emmitouflée.')],
      [d('Une boîte aux lettres'), d('avec nos deux noms dessus.')],
      [d('Mon exposition.'), d('Elle au premier rang, fière.')],
      [d('Deux vieux sur un banc, à Montmartre.'), d('Main dans la main.')],
      ['', ''],
      ['', ''],
    ], { onWarm: () => { g.music.cue('echo', { love: true }); g.grade.warm = 0.15; setTimeout(() => (g.grade.warm = 0), 2500); }, fin: 'Les dernières pages sont blanches.' });
  }),

  // ================= CHAPITRE 8 — MOI AUSSI =================
  matin: T(['s06.plaque', 'prov.mains.7'], async (t, g) => {
    t.amb({ hush: 1, city: 0.15 }, 0.2);
    t.music('reconstruction', { set: { color: 0, fragility: 0.15, dissolve: 0 } });
    g.grade.cold = 0.05; g.grade.desat = 0.6; g.grade.warm = 0.12;
    await t.show('s06.plaque', { kb: { z: 0.03, dur: 40 } });
    await t.say('Un matin, il ouvre la fenêtre.', { at: 'top' });
    await t.say('Il ne l’oublie pas. Il recommence, simplement.', { at: 'bottom', dur: 4 });
    await t.inset('prov.mains.7', { side: 'left' });
    await t.dessiner({ label: 'dessiner librement', mode: 'color', need: 2.6, onStroke: (p) => { g.grade.desat = 0.6 * (1 - p); g.grade.warm = 0.12 + 0.15 * p; g.music.p.color = p; } });
    await t.say('Pour lui, cette fois.', { at: 'right', dur: 3.5 });
    await t.inset(null);
  }),

  final: T(['s24.plaque'], async (t, g) => {
    t.amb({ hush: 0.8, city: 0.2 }, 0.1);
    t.music('reconstruction', { set: { color: 0.5 } });
    g.grade.desat = 0; g.grade.cold = 0; g.grade.warm = 0.22; g.grade.dark = 0;
    await t.show('s24.plaque', { kb: { z: 0.06, dur: 60 } });
    await t.wait(3);
    g.music.flag('ending');
    const fin = new Promise((res) => { g.music.on((ev) => ev === 'end' && res()); setTimeout(res, 70000); });
    await t.say('Je voulais tellement que tu me choisisses.', { at: 'center', dur: 4.5 });
    await t.wait(1);
    await t.say('J’ai fini par oublier de me choisir moi-même.', { at: 'center', dur: 4.5 });
    await t.wait(1.2);
    await t.say('Je ne regrette pas de t’avoir aimée.', { at: 'center', dur: 5 });
    g.fadeColor = '#0b0910'; g.fadeTarget = 1;
    await fin;
    await t.wait(6);
  }),
};
