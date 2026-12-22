import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recordScale, recordCustomization } from '../src/lib/calculatorAnalytics.ts';

test('dispatches only the approved parameters to the existing tag', () => {
  const calls = [];
  globalThis.window = { gtag: (...args) => calls.push(args) };
  recordScale(69, 'count');
  recordScale(100, 'weight');
  recordCustomization(3, 'custom_add_in_added');
  assert.deepEqual(calls, [
    ['event', 'recipe_scaled', { banana_count: 69, banana_quantity: 'bananas_69', scaling_input: 'count' }],
    ['event', 'recipe_scaled', { banana_count: 100, banana_quantity: 'bananas_100', scaling_input: 'weight' }],
    ['event', 'recipe_customized', { banana_count: 3, banana_quantity: 'bananas_3', customization_control: 'custom_add_in_added' }],
  ]);
});

test('ignores invalid counts and does not require a tag to be installed', () => {
  globalThis.window = { gtag: () => assert.fail('unexpected delivery') };
  for (const invalid of [0, 101, NaN, 3.5, '3']) recordScale(invalid, 'count');
  globalThis.window = {};
  assert.doesNotThrow(() => recordScale(1, 'count'));
});
