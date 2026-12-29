export const GRAMS_PER_BANANA = 120;
export const MIN_BANANA_GRAMS = 120;
export const MAX_BANANA_GRAMS = 12000;
const GRAMS_PER_CUP = 240;

export function wholeNumber(value: string, min: number, max: number) {
  const number = Number(value);
  return /^[0-9]+$/.test(value) && number >= min && number <= max ? number : null;
}

// Quantities for the three-banana reference loaf. Volume amounts use US measures.
const base = {
  flour: { grams: 195, volume: 1.625, unit: 'cup' },
  sugar: { grams: 135, volume: 0.675, unit: 'cup' },
  butter: { grams: 84, volume: 6, unit: 'tbsp' },
  milk: { grams: 30, volume: 2, unit: 'tbsp' },
  vanilla: { grams: 3.75, volume: 0.75, unit: 'tsp' },
  bakingPowder: { grams: 4, volume: 1, unit: 'tsp' },
  bakingSoda: { grams: 2.5, volume: 0.5, unit: 'tsp' },
  salt: { grams: 1.5, volume: 0.25, unit: 'tsp' },
  cinnamon: { grams: 1.5, volume: 0.375, unit: 'tsp' },
  nuts: { grams: 52.5, volume: 6, unit: 'tbsp' },
  chocolate: { grams: 52.5, volume: 6, unit: 'tbsp' },
} as const;

export type Ingredient = keyof typeof base;
export type BakeFormat = 'loaf' | 'muffins';

export function scaleRecipe(grams: number) {
  const ratio = grams / 360;
  const eggs = Math.max(1, Math.round(2 * ratio));
  const batterGrams = Math.round(grams + 50 * eggs + ratio * (
    base.flour.grams + base.sugar.grams + base.butter.grams + base.milk.grams + base.vanilla.grams +
    base.bakingPowder.grams + base.bakingSoda.grams + base.salt.grams
  ));
  return {
    eggs,
    batterGrams,
    mashedCups: grams / GRAMS_PER_CUP,
    bananaEquivalent: grams / GRAMS_PER_BANANA,
    muffins: Math.max(1, Math.round(batterGrams / 75)),
    ingredient(key: Ingredient) {
      const item = base[key];
      return { grams: item.grams * ratio, volume: item.volume * ratio, unit: item.unit };
    },
  };
}

interface SharedRecipe {
  grams: number;
  bakeFormat: BakeFormat;
  isMetric: boolean;
}

export function readRecipeLink(hash: string): SharedRecipe {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  return {
    grams: wholeNumber(params.get('grams') ?? '', MIN_BANANA_GRAMS, MAX_BANANA_GRAMS) ?? 360,
    bakeFormat: params.get('bake') === 'muffins' ? 'muffins' : 'loaf',
    isMetric: params.get('units') !== 'cups',
  };
}

export function recipeLink(origin: string, recipe: SharedRecipe) {
  const url = new URL('/', origin);
  url.hash = new URLSearchParams({
    grams: String(recipe.grams),
    bake: recipe.bakeFormat,
    units: recipe.isMetric ? 'metric' : 'cups',
  }).toString();
  return url.href;
}
