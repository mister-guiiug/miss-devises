// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { PAYS, symbole, sprite } from './drapeaux-sprite.ts';

const svg = (corps: string, viewBox = '0 0 90 60') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${corps}</svg>`;

describe('symbole', () => {
  it('garde le dessin et son cadre, sous le code du pays', () => {
    expect(symbole('NP', svg('<path d="M0 0z"/>', '0 85.333 513 342'))).toBe(
      '<symbol id="NP" viewBox="0 85.333 513 342" preserveAspectRatio="xMidYMid slice"><path d="M0 0z"/></symbol>'
    );
  });

  it('refuse un dessin qui déborderait sur ses voisins', () => {
    // Un identifiant ou une feuille vaut pour TOUT le fichier : deux drapeaux
    // qui nomment chacun leur dégradé « a » se peindraient l'un l'autre.
    for (const corps of [
      '<g id="a"/>',
      '<path fill="url(#a)"/>',
      '<style>.a{fill:red}</style>',
    ]) {
      expect(() => symbole('FR', svg(corps)), corps).toThrow(/FR/);
    }
  });

  it('refuse un fichier dont il ne lit pas le cadre', () => {
    expect(() => symbole('FR', '<svg><path/></svg>')).toThrow(/FR/);
  });
});

describe('sprite', () => {
  it('réunit chaque pays livré, une fois, depuis la bibliothèque', () => {
    const ids = [...sprite().matchAll(/<symbol id="([A-Z]{2})"/g)].map(
      m => m[1]
    );
    expect(ids).toEqual([...PAYS]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
