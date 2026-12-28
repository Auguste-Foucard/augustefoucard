// Met en ligne le jeu. La progression vit dans l'objet durable « League » : un déploiement ne l'efface jamais.
//   node scripts/deploy.mjs                     met à jour le code, garde l'adresse, le code d'accès et les données
//   node scripts/deploy.mjs --init              première fois : crée l'adresse secrète, le code d'accès et la clé d'administration
//   node scripts/deploy.mjs --route=domaine.fr  branche en plus <adresse secrète>* de ce domaine sur le jeu
// Les secrets sont écrits dans .deploy.json (ignoré par git) et dans les secrets Cloudflare, nulle part ailleurs.
import { execFileSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const F = '.deploy.json', init = process.argv.includes('--init'), zone = process.argv.find((a) => a.startsWith('--route='))?.slice(8);
const pick = (n, abc) => Array.from({ length: n }, () => abc[randomInt(abc.length)]).join('');
const wr = (...a) => execFileSync('npx', ['wrangler', ...a], { stdio: 'inherit' });
let s = existsSync(F) ? JSON.parse(readFileSync(F, 'utf8')) : null;
if (init && s) throw new Error(F + ' existe déjà : relance sans --init, sinon l’adresse changerait.');
if (init) { s = { GAME_PATH: '/g-' + pick(20, 'abcdefghjkmnpqrstuvwxyz23456789'), ACCESS_CODE: pick(8, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'), ADMIN_KEY: pick(40, 'abcdefghijkmnpqrstuvwxyz23456789') }; writeFileSync(F, JSON.stringify(s, null, 2), { mode: 0o600 }); }
if (init) { const d = mkdtempSync(join(tmpdir(), 'ppl-')), f = join(d, 's.json'); try { writeFileSync(f, JSON.stringify(s), { mode: 0o600 }); wr('deploy', '--secrets-file', f); } finally { rmSync(d, { recursive: true, force: true }); } } else wr('deploy');
if (zone) {
  if (!s) throw new Error('--route a besoin de ' + F);
  const T = process.env.CLOUDFLARE_API_TOKEN, api = async (p, o = {}) => { const r = await fetch('https://api.cloudflare.com/client/v4' + p, { ...o, headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'application/json' } }), j = await r.json(); if (!j.success) throw new Error(JSON.stringify(j.errors)); return j.result; };
  const z = (await api('/zones?name=' + zone))[0]; if (!z) throw new Error('Domaine introuvable : ' + zone); const pattern = zone + s.GAME_PATH + '*', all = await api(`/zones/${z.id}/workers/routes`), old = all.find((r) => r.pattern === pattern);
  if (!old) await api(`/zones/${z.id}/workers/routes`, { method: 'POST', body: JSON.stringify({ pattern, script: 'pocket-putt' }) }); console.log('Route en place sur', zone);
}
