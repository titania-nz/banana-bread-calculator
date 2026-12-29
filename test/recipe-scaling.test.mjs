import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readRecipeLink, recipeLink, scaleRecipe, wholeNumber } from '../src/lib/recipeScaling.ts';

test('scales from exact weight even within the same approximate banana count', () => {
  const measured = scaleRecipe(275);
  assert.equal(measured.ingredient('flour').grams, 195 * (275 / 360));
  assert.equal(measured.mashedCups, 275 / 240);
  assert.ok(scaleRecipe(276).ingredient('butter').grams > measured.ingredient('butter').grams);
  assert.equal(wholeNumber('120', 120, 12000), 120);
  for (const invalid of ['', '119', '12001', '121.5', '1e3']) {
    assert.equal(wholeNumber(invalid, 120, 12000), null);
  }
});

test('uses at least one whole egg and two eggs for the three-banana batch', () => {
  assert.equal(scaleRecipe(120).eggs, 1);
  assert.equal(scaleRecipe(360).eggs, 2);
  assert.equal(scaleRecipe(360).muffins, 12);
  assert.equal(scaleRecipe(449).eggs, 2);
  assert.equal(scaleRecipe(450).eggs, 3);
  assert.equal(scaleRecipe(720).eggs, 4);
  for (let grams = 120; grams <= 12000; grams++) {
    const recipe = scaleRecipe(grams);
    assert.ok(Number.isInteger(recipe.eggs) && recipe.eggs >= 1);
  }
});

test('shared links restore grams, bake format and units', () => {
  const selection = { grams: 275, bakeFormat: 'muffins', isMetric: false };
  const link = new URL(recipeLink('https://bananabreadcalculator.com', selection));
  assert.equal(link.pathname, '/');
  assert.equal(link.search, '');
  assert.deepEqual(readRecipeLink(link.hash), selection);
  assert.deepEqual(readRecipeLink('#grams=NaN&bake=other&units=unknown'), {
    grams: 360, bakeFormat: 'loaf', isMetric: true,
  });
});
