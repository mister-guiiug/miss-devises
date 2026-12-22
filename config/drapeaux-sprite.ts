import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

/**
 * LES DRAPEAUX EN UN SEUL FICHIER (spécification 002, recherche R4).
 *
 * Ils étaient 170 fichiers d'environ 600 octets. Workbox installe son précache
 * UN FICHIER APRÈS L'AUTRE : mesuré en production le 22/12/2026, le service
 * worker mettait 26 s à s'installer pour 0,6 Mo, et qui partait avant n'avait
 * pas l'application hors ligne. Réunis, ils coûtent un seul aller-retour.
 *
 * Un sprite et non des chaînes dans le JavaScript : le budget de poids n'en
 * porte rien, et le navigateur ne les analyse pas au démarrage.
 */

/**
 * Les pays livrés : ceux des devises que les deux sources publient et
 * qu'`Intl` sait nommer, anciennes monnaies de l'euro comprises (le franc, le
 * mark : la source de marché les cote encore). `src/domain/drapeaux.test.ts`
 * vérifie que la liste les couvre toutes, et rien de plus.
 */
// prettier-ignore
export const PAYS = [
  'AE', 'AF', 'AL', 'AM', 'AO', 'AR', 'AT', 'AU', 'AW', 'AZ', 'BA', 'BB',
  'BD', 'BE', 'BG', 'BH', 'BI', 'BM', 'BN', 'BO', 'BR', 'BS', 'BT', 'BW',
  'BY', 'BZ', 'CA', 'CD', 'CH', 'CL', 'CN', 'CO', 'CR', 'CU', 'CV', 'CY',
  'CZ', 'DE', 'DJ', 'DK', 'DO', 'DZ', 'EE', 'EG', 'ER', 'ES', 'ET', 'EU',
  'FI', 'FJ', 'FK', 'FR', 'GB', 'GE', 'GH', 'GI', 'GM', 'GN', 'GR', 'GT',
  'GY', 'HK', 'HN', 'HR', 'HT', 'HU', 'ID', 'IE', 'IL', 'IN', 'IQ', 'IR',
  'IS', 'IT', 'JM', 'JO', 'JP', 'KE', 'KG', 'KH', 'KM', 'KP', 'KR', 'KW',
  'KY', 'KZ', 'LA', 'LB', 'LK', 'LR', 'LS', 'LT', 'LU', 'LV', 'LY', 'MA',
  'MD', 'MG', 'MK', 'MM', 'MN', 'MO', 'MR', 'MT', 'MU', 'MV', 'MW', 'MX',
  'MY', 'MZ', 'NA', 'NG', 'NI', 'NL', 'NO', 'NP', 'NZ', 'OM', 'PA', 'PE',
  'PG', 'PH', 'PK', 'PL', 'PT', 'PY', 'QA', 'RO', 'RS', 'RU', 'RW', 'SA',
  'SB', 'SC', 'SD', 'SE', 'SG', 'SH', 'SI', 'SK', 'SL', 'SO', 'SR', 'SS',
  'ST', 'SV', 'SY', 'SZ', 'TH', 'TJ', 'TM', 'TN', 'TO', 'TR', 'TT', 'TW',
  'TZ', 'UA', 'UG', 'US', 'UY', 'UZ', 'VE', 'VN', 'VU', 'WS', 'YE', 'ZA',
  'ZM', 'ZW',
] as const;

/** Un drapeau de la bibliothèque, en symbole nommé par le code du pays. */
export function symbole(pays: string, svg: string): string {
  const lu = /^<svg\b[^>]*\bviewBox="([^"]+)"[^>]*>(.*)<\/svg>\s*$/s.exec(svg);
  if (!lu) throw new Error(`drapeau ${pays} : SVG inattendu, cadre illisible`);
  const [, cadre, dessin] = lu;
  if (/\sid=|url\(|<style\b/.test(dessin!)) {
    throw new Error(
      `drapeau ${pays} : un identifiant ou une feuille de style vaudrait pour tout le sprite`
    );
  }
  // `slice` : le drapeau remplit son cadre 3 : 2, comme `object-fit: cover`.
  return `<symbol id="${pays}" viewBox="${cadre}" preserveAspectRatio="xMidYMid slice">${dessin}</symbol>`;
}

const fichierDe = (pays: string) =>
  new URL(
    `../node_modules/country-flag-icons/3x2/${pays}.svg`,
    import.meta.url
  );

/** Le fichier entier. */
export function sprite(): string {
  const symboles = PAYS.map(p =>
    symbole(p, readFileSync(fichierDe(p), 'utf8'))
  );
  return `<svg xmlns="http://www.w3.org/2000/svg">${symboles.join('')}</svg>\n`;
}

const MODULE = 'virtual:drapeaux';
const RESOLU = `\0${MODULE}`;
const ADRESSE_DEV = '@drapeaux.svg';

/**
 * `virtual:drapeaux` rend l'adresse du sprite et les pays qu'il contient. Au
 * build, c'est un fichier à empreinte sous `assets/`, donc précaché ; en
 * développement, le serveur l'engendre.
 */
export function drapeauxPlugin(): Plugin {
  let base = '/';
  let build = false;
  return {
    name: 'miss-devises:drapeaux',
    configResolved(config) {
      base = config.base;
      build = config.command === 'build';
    },
    resolveId: id => (id === MODULE ? RESOLU : undefined),
    load(id) {
      if (id !== RESOLU) return undefined;
      const adresse = build
        ? `import.meta.ROLLUP_FILE_URL_${this.emitFile({ type: 'asset', name: 'drapeaux.svg', source: sprite() })}`
        : JSON.stringify(base + ADRESSE_DEV);
      return `export const SPRITE = ${adresse};\nexport const PAYS = ${JSON.stringify(PAYS)};\n`;
    },
    configureServer(server) {
      server.middlewares.use((requete, reponse, suite) => {
        if (requete.url?.split('?')[0] !== base + ADRESSE_DEV) return suite();
        reponse.setHeader('Content-Type', 'image/svg+xml');
        reponse.end(sprite());
      });
    },
  };
}
