/** Catalogue de la boutique. Le serveur ne reçoit qu'un identifiant d'offre : prix et quantités viennent toujours d'ici. */
export interface Pack { id: string; gems: number; cents: number }
export const PACKS: Pack[] = [{ id: 'd100', gems: 100, cents: 199 }, { id: 'd300', gems: 300, cents: 499 }, { id: 'd700', gems: 700, cents: 999 }, { id: 'd1500', gems: 1500, cents: 1999 }, { id: 'd4000', gems: 4000, cents: 4999 }];
/** Diamants contre pièces, dans ce sens seulement. */
export const SWAPS: { gems: number; coins: number }[] = [{ gems: 20, coins: 500 }, { gems: 50, coins: 1400 }, { gems: 100, coins: 3000 }, { gems: 250, coins: 8000 }, { gems: 500, coins: 17500 }, { gems: 1000, coins: 40000 }];
export const euros = (cents: number) => (cents / 100).toFixed(2).replace('.', ',') + ' €';
/** Avantage d'une offre par rapport à la plus petite, en pourcentage entier, jamais arrondi vers le haut. */
export const extra = (got: number, paid: number, got0: number, paid0: number) => Math.floor(((got * paid0) / (paid * got0) - 1) * 100 + 1e-9);
/** Une ligne d'historique. `buy` achat, `swap` échange, `back` diamants repris après un remboursement, `again` diamants rendus. */
export interface Trade { k: 'buy' | 'swap' | 'back' | 'again'; gems: number; coins: number; cents: number; ts: number }
