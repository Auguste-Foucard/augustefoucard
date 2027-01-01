-- Tout le jeu tient dans ce schéma privé : rien d'autre n'est créé ni modifié. Pour tout retirer : drop schema ppl cascade;
create schema if not exists ppl;
revoke all on schema ppl from public;
create table if not exists ppl.conf (k text primary key, v text not null);
create table if not exists ppl.state (id int primary key check (id = 1), seq bigint not null default 0, wake bigint, mem jsonb);
insert into ppl.state(id) values (1) on conflict do nothing;
create table if not exists ppl.log (seq bigint primary key, data jsonb not null, at timestamptz not null default now());
create table if not exists ppl.snaps (seq bigint primary key, data bytea not null, at timestamptz not null default now());
create table if not exists ppl.conns (id text primary key, uid text not null, seen bigint not null, seq bigint not null default 0, bid text);
-- Commandes Stripe. `st` : open, paid, expired, refunded, disputed, lost, odd (montant inattendu). `ref` diamants remboursés, `back` repris, `due` restant à reprendre.
create table if not exists ppl.pay (id text primary key, uid text not null, pack text not null, gems int not null check (gems > 0), cents int not null check (cents > 0), live boolean not null, st text not null default 'open', pi text unique, ref int not null default 0, back int not null default 0, due int not null default 0, at timestamptz not null default now(), paid timestamptz, chk timestamptz);
-- Rétractation : { n nom, at date, k diamants repris, c centimes remboursés, s 'todo' puis 'done', r remboursement Stripe }.
alter table ppl.pay add column if not exists wd jsonb;
create index if not exists pay_uid on ppl.pay(uid, at); alter table ppl.pay enable row level security;
alter table ppl.conf enable row level security; alter table ppl.state enable row level security; alter table ppl.log enable row level security; alter table ppl.snaps enable row level security; alter table ppl.conns enable row level security;
-- Signalements de joueurs : `a` signale `b` (pseudos dans `an` et `bn`), `ctx` : derniers messages du joueur signalé.
create table if not exists ppl.reports (id bigint generated always as identity primary key, at timestamptz not null default now(), a text not null, an text not null, b text not null, bn text not null, why text not null, ctx text not null default '');
alter table ppl.reports enable row level security;
