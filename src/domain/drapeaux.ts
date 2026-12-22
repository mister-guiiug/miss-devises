import { PAYS, SPRITE } from 'virtual:drapeaux';

/**
 * LE DRAPEAU D'UNE DEVISE (spécification 002, récit 2, recherche R4).
 *
 * ISO 4217 prend les deux premières lettres d'un code de devise à ISO 3166 :
 * EGP est la livre d'Égypte (EG), CHF le franc de Suisse (CH). Trois règles
 * complètent celle-là :
 *
 * - l'euro montre le drapeau européen ;
 * - un code en X n'appartient à aucun pays (franc CFA, franc CFP, dollar des
 *   Caraïbes orientales, florin caribéen) : signe neutre. LE PIÈGE EST RÉEL :
 *   la bibliothèque des drapeaux a des fichiers XA, XO et XC, codes
 *   « attribués par l'utilisateur » qu'elle donne à l'Abkhazie, à l'Ossétie du
 *   Sud et à Chypre du Nord. La règle des deux lettres aurait donné au franc
 *   CFA d'Afrique centrale le drapeau de l'Abkhazie ;
 * - le florin antillais (ANG) est celui d'un pays dissous (AN) : neutre.
 */
export function paysDe(code: string): string | undefined {
  if (code === 'EUR') return 'EU';
  if (code.startsWith('X') || SANS_PAYS.has(code)) return undefined;
  return code.slice(0, 2);
}

const SANS_PAYS = new Set(['ANG']);

/**
 * Les pays dont un drapeau est livré. Ils vivent dans UN fichier, un symbole
 * par pays, émis par Vite et précaché par le service worker : la liste et sa
 * raison sont dans `config/drapeaux-sprite.ts`.
 */
export const PAYS_LIVRES: ReadonlySet<string> = new Set(PAYS);

/** L'adresse du drapeau d'une devise, ou rien : signe neutre. */
export function drapeauDe(code: string): string | undefined {
  const pays = paysDe(code);
  return pays !== undefined && PAYS_LIVRES.has(pays)
    ? `${SPRITE}#${pays}`
    : undefined;
}
