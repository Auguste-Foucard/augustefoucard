/** Schéma versionné. On AJOUTE une entrée à la fin pour faire évoluer la base ; on ne modifie jamais une entrée existante. */
const MIGRATIONS = [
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
];
export function migrate(sql: SqlStorage) {
  sql.exec('CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v INTEGER)');
  const v = (sql.exec('SELECT v FROM meta WHERE k=?', 'schema').toArray()[0]?.v as number) ?? 0;
  for (let i = v; i < MIGRATIONS.length; i++) { sql.exec(MIGRATIONS[i]); sql.exec('INSERT OR REPLACE INTO meta VALUES(?,?)', 'schema', i + 1); }
}
