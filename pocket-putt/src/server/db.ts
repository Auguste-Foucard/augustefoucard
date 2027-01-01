/** Schéma versionné. On AJOUTE une entrée à la fin pour faire évoluer la base ; on ne modifie jamais une entrée existante. */
export const MIGRATIONS = [
  `CREATE TABLE users(id TEXT PRIMARY KEY, code TEXT UNIQUE, name TEXT, lname TEXT UNIQUE, pw TEXT, salt TEXT, rec TEXT, created INTEGER, seen INTEGER, data TEXT);
   CREATE TABLE sessions(h TEXT PRIMARY KEY, uid TEXT, ts INTEGER); CREATE INDEX s_uid ON sessions(uid);
   CREATE TABLE friends(a TEXT, b TEXT, ok INTEGER, ts INTEGER, PRIMARY KEY(a,b)); CREATE INDEX f_b ON friends(b);
   CREATE TABLE ladders(uid TEXT, l TEXT, season INTEGER, rating INTEGER, peak INTEGER, w INTEGER, x INTEGER, streak INTEGER, best INTEGER, PRIMARY KEY(uid,l)); CREATE INDEX l_r ON ladders(l,season,rating);
   CREATE TABLE pairs(k TEXT PRIMARY KEY, a TEXT, b TEXT, rating INTEGER, peak INTEGER, w INTEGER, x INTEGER, cw INTEGER, cx INTEGER); CREATE INDEX p_a ON pairs(a); CREATE INDEX p_b ON pairs(b);
   CREATE TABLE matches(id TEXT PRIMARY KEY, ts INTEGER, data TEXT);
   CREATE TABLE mp(uid TEXT, id TEXT, ts INTEGER, PRIMARY KEY(uid,id)); CREATE INDEX mp_t ON mp(uid,ts);
   CREATE TABLE tours(id TEXT PRIMARY KEY, ts INTEGER, data TEXT);
   CREATE TABLE tp(uid TEXT, id TEXT, ts INTEGER, place INTEGER, PRIMARY KEY(uid,id));
   CREATE TABLE daily(day INTEGER, uid TEXT, tries INTEGER, score REAL, time REAL, shots INTEGER, pen INTEGER, PRIMARY KEY(day,uid));
   CREATE TABLE live(id TEXT PRIMARY KEY, kind TEXT, data TEXT);`,
  `CREATE TABLE events(id TEXT PRIMARY KEY, start INTEGER, end INTEGER, data TEXT);
   CREATE TABLE evpts(ev TEXT, uid TEXT, pts INTEGER, w INTEGER, n INTEGER, ts INTEGER, PRIMARY KEY(ev,uid)); CREATE INDEX evp ON evpts(ev,pts);`,
  `CREATE TABLE bm(bot TEXT, ts INTEGER, data TEXT); CREATE INDEX bm_b ON bm(bot,ts);`,
  `CREATE TABLE duos(k TEXT PRIMARY KEY, a TEXT, b TEXT, rating INTEGER, peak INTEGER, w INTEGER, x INTEGER, streak INTEGER, best INTEGER); CREATE INDEX d_a ON duos(a); CREATE INDEX d_b ON duos(b);`,
  // Elo : le 2v2 contre les bots devient un classement par joueur, repris de son meilleur duo ; les points de tournoi rejoignent la même échelle que les autres.
  `INSERT OR IGNORE INTO ladders(uid,l,season,rating,peak,w,x,streak,best) SELECT u,'botduo',1,MAX(rating),MAX(peak),SUM(w),SUM(x),0,MAX(best) FROM (SELECT a AS u,rating,peak,w,x,best FROM duos UNION ALL SELECT b,rating,peak,w,x,best FROM duos) GROUP BY u;
   UPDATE ladders SET rating=rating+1000, peak=peak+1000 WHERE l='tour';`,
  // Photos de profil : une petite image par joueur, remplacée à chaque changement.
  `CREATE TABLE photos(uid TEXT PRIMARY KEY, v INTEGER, data TEXT);`,
  // Messagerie privée. `k` réunit les deux amis ; `dmr` retient le dernier message lu par chacun.
  `CREATE TABLE dm(id INTEGER PRIMARY KEY, k TEXT, a TEXT, b TEXT, ts INTEGER, txt TEXT); CREATE INDEX dm_k ON dm(k,id); CREATE INDEX dm_b ON dm(b,id);
   CREATE TABLE dmr(uid TEXT, f TEXT, id INTEGER, PRIMARY KEY(uid,f));`,
  // Replays : les tirs des dernières rencontres (kind 0) et les plus beaux coups (kind 1) de chaque joueur.
  `CREATE TABLE films(id TEXT PRIMARY KEY, uid TEXT, kind INTEGER, score INTEGER, ts INTEGER, data TEXT); CREATE INDEX fm_u ON films(uid,kind,ts);`,
  // Un seul classement. Il part du meilleur des deux classements 1v1 déjà joués (à défaut, du meilleur autre) ; le record, les victoires et les défaites réunissent tous les modes.
  // Les anciennes lignes et la table `pairs` restent en base, sans être lues. `duos` ne sert plus qu'au bilan commun de deux amis.
  `INSERT OR IGNORE INTO ladders(uid,l,season,rating,peak,w,x,streak,best) SELECT t.uid,'global',MAX(t.season),(SELECT q.rating FROM ladders q WHERE q.uid=t.uid AND q.l<>'global' ORDER BY (q.w+q.x>0) DESC,(q.l IN ('bots','duel')) DESC,q.rating DESC LIMIT 1),MAX(t.peak),SUM(t.w),SUM(t.x),0,MAX(t.best) FROM ladders t WHERE t.l<>'global' GROUP BY t.uid;
   INSERT OR IGNORE INTO duos(k,a,b,rating,peak,w,x,streak,best) SELECT k,a,b,1000,1000,0,0,0,0 FROM pairs WHERE w+x>0;
   UPDATE duos SET w=w+COALESCE((SELECT p.w FROM pairs p WHERE p.k=duos.k),0), x=x+COALESCE((SELECT p.x FROM pairs p WHERE p.k=duos.k),0);`,
  // Notifications push : un abonnement par appareil, rattaché au compte qui y est connecté (`w` : m messages, i invitations, f demandes d'ami).
  // `inv` garde la dernière invitation de chaque ami, pour la retrouver en ouvrant le jeu.
  `CREATE TABLE push(ep TEXT PRIMARY KEY, uid TEXT, k TEXT, a TEXT, w TEXT, ts INTEGER); CREATE INDEX pu_u ON push(uid);
   CREATE TABLE inv(t TEXT, f TEXT, code TEXT, ts INTEGER, seen INTEGER, data TEXT, PRIMARY KEY(t,f));`,
  // Cadeaux déposés par l'administration : une balle, de la part de quelqu'un. La ligne disparaît quand le joueur ouvre le paquet.
  `CREATE TABLE gifts(id INTEGER PRIMARY KEY, uid TEXT, ball TEXT, who TEXT, ts INTEGER); CREATE INDEX gi_u ON gifts(uid,id);`,
  // Balles uniques : une seule propriétaire, inscrite au moment du cadeau. La clé interdit d'en avoir une seconde.
  `CREATE TABLE solo(ball TEXT PRIMARY KEY, uid TEXT NOT NULL);`,
  // Boutique : achats et échanges de chaque joueur. Pour un achat, `id` est la commande Stripe : la clé interdit de la créditer deux fois. `seen` : réception déjà montrée.
  `CREATE TABLE trades(id TEXT PRIMARY KEY, uid TEXT NOT NULL, k TEXT, gems INTEGER, coins INTEGER, cents INTEGER, ts INTEGER, seen INTEGER); CREATE INDEX tr_u ON trades(uid,ts);`,
  // Saisons : la place mondiale de chacun, relevée une seule fois au moment où la saison se termine.
  `CREATE TABLE sfin(uid TEXT, n INTEGER, place INTEGER, tot INTEGER, PRIMARY KEY(uid,n));`,
  // Vie sociale : joueurs bloqués (`a` a bloqué `b`) et signalements. `ctx` : derniers messages du joueur signalé dans la partie en cours.
  `CREATE TABLE blocks(a TEXT, b TEXT, ts INTEGER, PRIMARY KEY(a,b)); CREATE INDEX bl_b ON blocks(b);
   CREATE TABLE reports(a TEXT, b TEXT, why TEXT, ctx TEXT, ts INTEGER, PRIMARY KEY(a,b,ts));`,
];
export function migrate(sql: SqlStorage) {
  sql.exec('CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v INTEGER)');
  const v = (sql.exec('SELECT v FROM meta WHERE k=?', 'schema').toArray()[0]?.v as number) ?? 0;
  for (let i = v; i < MIGRATIONS.length; i++) { sql.exec(MIGRATIONS[i]); sql.exec('INSERT OR REPLACE INTO meta VALUES(?,?)', 'schema', i + 1); }
}
