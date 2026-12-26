/**
 * examples.test.js: Checks the example spells of every kind of spell are complete and safe to show.
 * Run with: npm run test:unit
 * Depends on: src/spells/index.js, src/spellbook.js, src/incantation.js.
 * DEV NOTE: The "See Examples" pop-up shows all seven answers of each example, and the picker
 * under the spell name fills in I to III, so every example must fill every ingredient.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPELLS, getSpell } from '../../src/spells/index.js';
import { MAX_FIELD_LENGTH, MAX_NAME_LENGTH } from '../../src/spellbook.js';
import { normalizeDraft, scoreSpell, getCounsel } from '../../src/incantation.js';

test('The Offering has three examples, including the restaurant meal chooser and Night Shift Sleep', () => {
  const names = getSpell('app').examples.map((example) => example.name);
  assert.equal(names.length, 3);
  assert.ok(names.includes('Local Bites'));
  assert.ok(names.includes('Night Shift Sleep'));
});

test('every spell has at least two examples, and no two share an id', () => {
  for (const spell of SPELLS) assert.ok(spell.examples.length >= 2, spell.name);
  const ids = SPELLS.flatMap((spell) => spell.examples.map((example) => example.id));
  assert.equal(new Set(ids).size, ids.length);
});

for (const spell of SPELLS) {
  const required = spell.ingredients.filter((ingredient) => ingredient.required).map((ingredient) => ingredient.id);

  test(`${spell.name}: every example answers all seven ingredients, within the length caps`, () => {
    for (const example of spell.examples) {
      assert.ok(example.name.length <= MAX_NAME_LENGTH, example.name);
      for (const ingredient of spell.ingredients) {
        const answer = example.fields[ingredient.id];
        assert.ok(answer && answer.trim(), `${example.name} answers ${ingredient.id}`);
        assert.ok(answer.length <= MAX_FIELD_LENGTH);
      }
      // Normalizing changes nothing: no hidden characters or odd line endings in the examples.
      assert.deepEqual(normalizeDraft(example, spell.id).fields, { ...example.fields });
    }
  });

  test(`${spell.name}: the picker fills the required ingredients, enough to cast`, () => {
    for (const example of spell.examples) {
      const fields = Object.fromEntries(required.map((id) => [id, example.fields[id]]));
      assert.equal(scoreSpell({ spell: spell.id, name: example.name, fields }).canCast, true, example.name);
    }
  });

  test(`${spell.name}: examples practise what they preach, no Counsel warnings`, () => {
    for (const example of spell.examples) {
      assert.deepEqual(getCounsel({ ...example, spell: spell.id }), [], example.name);
    }
  });
}
