// Réglages globaux du duel. Tout ce qui est ici est modifiable en direct depuis le panneau de debug.
export const FPS = 60;
export const DT = 1 / FPS;

export const GLOBAL_DEFAULTS = {
  gravity: 36,            // u/s²
  groundFriction: 20,     // décélération au sol (u/s²) d'un personnage éjecté
  iceFriction: 3.4,       // décélération sur la glace
  airDrag: 0.9,           // freinage horizontal en l'air (1/s)
  kbScale: 1,             // multiplicateur global d'éjection
  hitstunScale: 1,        // multiplicateur global d'étourdissement
  hitstopScale: 1,        // multiplicateur global du gel à l'impact
  shakeScale: 1,          // tremblements de caméra
  comboDecay: 0.8,        // chaque coup d'une même chaîne réduit l'étourdissement suivant
  comboBreakHits: 6,      // au-delà, la victime se libère (anti-blocage infini)
  comboBreakTime: 2.6,    // durée max (s) d'une chaîne avant libération
  breakInvuln: 0.5,       // invulnérabilité (s) après une libération de combo
  staleFactor: 0.07,      // un même coup répété perd de la puissance
  statusDR: 0.5,          // rendement décroissant des effets répétés (glace, brûlure...)
  respawnInvuln: 2,       // invulnérabilité après réapparition (s)
  stocks: 3,
  ultChargeDeal: 1.15,    // % de jauge gagnés par % infligé
  ultChargeTake: 0.55,    // % de jauge gagnés par % reçu
  ultChargeIdle: 0.7,     // % de jauge par seconde
  timeScale: 1,           // ralenti global (analyse)
  airDashPop: 7,          // impulsion verticale du dash de récupération
  fallKillY: -5,          // hauteur sous laquelle le KO est validé
};

export const ARENA = { hw: 5.9, hd: 3.7, r: 1.5 };
// Échelle visuelle des personnages (les portées des compétences sont en unités monde).
export const CHAR_SCALE = 1.4;

export const TEAM_COLORS = ['#ffd36b', '#8fd3ff'];

// Couleurs par élément (lisibilité des effets).
export const ELEMENT = {
  ice: { main: 0x9fe4ff, light: 0xeafaff, dark: 0x3f86d6 },
  fire: { main: 0xff8a3d, light: 0xffe08a, dark: 0xd63b1f },
  nature: { main: 0xa8e07a, light: 0xf4ffd6, dark: 0x4f9a52 },
};
