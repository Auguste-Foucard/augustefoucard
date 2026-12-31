import { League } from './league.ts';
export { League };
export interface Env { LEAGUE: DurableObjectNamespace<League>; ASSETS: Fetcher; GAME_PATH: string; ADMIN_KEY?: string; /** clé publique des notifications (version Supabase seulement) */ VAPID_PUB?: string; /** bancs d'essai : accepte n'importe quel service de push */ PUSH_ANY?: string; /** bancs d'essai : temps de recherche en ms */ WAIT_MS?: string }

const HEADERS: Record<string, string> = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet, noimageindex', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url), base = env.GAME_PATH;
    if (!base || base.length < 12) return new Response('Configuration incomplète', { status: 503 });
    if (url.pathname === base) return Response.redirect(url.origin + base + '/', 302);
    if (!url.pathname.startsWith(base + '/')) return new Response('Not found', { status: 404, headers: { 'X-Robots-Tag': 'noindex' } });
    const path = url.pathname.slice(base.length);
    if (path.startsWith('/api/')) return env.LEAGUE.get(env.LEAGUE.idFromName('main'), { locationHint: 'weur' }).fetch(req);
    const r = await env.ASSETS.fetch(new Request(url.origin + path, { headers: req.headers }));
    const h = new Headers(r.headers);
    for (const [k, v] of Object.entries(HEADERS)) h.set(k, v);
    h.set('Cache-Control', /\/assets\//.test(path) && r.ok ? 'public, max-age=31536000, immutable' : 'no-cache');
    return new Response(r.body, { status: r.status, headers: h });
  },
} satisfies ExportedHandler<Env>;
