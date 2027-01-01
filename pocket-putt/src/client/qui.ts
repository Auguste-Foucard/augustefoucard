/** Portraits et pseudos touchables : partout dans le jeu, ils ouvrent la fiche du joueur (voir `fiche.ts`). */
type Any = Record<string, any>;
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Ce qui rend un portrait ou un pseudo touchable. */
export const lien = (o: Any) => (o.uid ? (/^[\w-]+$/.test(o.uid) ? ` data-u="${o.uid}"` : '') : o.name ? ` data-u="*${esc(o.name)}"` : '');
/** Un pseudo qui ouvre la fiche de son joueur. */
export const qui = (o: Any, tag = 'b') => `<${tag}${lien(o)}>${esc(o.name)}</${tag.split(' ')[0]}>`;
/** Une équipe du tableau : chaque pseudo ouvre sa propre fiche. */
export const equipe = (e: Any) => (e.l?.length ? e.l.map((f: Any) => qui(f, 'span')).join(' &amp; ') : esc(e.name));
