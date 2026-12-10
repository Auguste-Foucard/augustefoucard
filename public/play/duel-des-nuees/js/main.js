// Point d'entrée : vérifie WebGL, lance le jeu et retire l'écran de chargement.
const ld = document.getElementById('loading');

function fail(msg) {
  ld.classList.add('error');
  ld.querySelector('.ld-bar').outerHTML = `<p class="ld-err">${msg}</p>`;
}

const gl = (() => { try { const c = document.createElement('canvas'); return c.getContext('webgl2') || c.getContext('webgl'); } catch { return null; } })();
if (!gl) fail('Votre navigateur ne prend pas en charge WebGL, nécessaire pour afficher l’arène en 3D.');
else {
  import('./game.js').then(({ Game }) => {
    const game = new Game();
    window.__game = game;
    requestAnimationFrame(() => { ld.classList.add('done'); setTimeout(() => ld.remove(), 700); });
  }).catch((e) => { console.error(e); fail('Le jeu n’a pas pu démarrer. Rechargez la page pour réessayer.'); });
}
