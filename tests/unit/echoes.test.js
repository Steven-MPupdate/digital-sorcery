/**
 * echoes.test.js: Checks the in-depth conversation: which follow-up question comes next.
 * Run with: npm run test:unit
 * Depends on: src/echoes.js, src/spells/index.js.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findEcho, findHeardWord } from '../../src/echoes.js';
import { SPELLS } from '../../src/spells/index.js';

const flow = (text, rest = {}) => ({ spell: 'feature', fields: { flow: text }, ...rest });

test('every Echo has a question and an id of its own', () => {
  for (const spell of SPELLS) {
    const echoes = spell.ingredients.flatMap((ingredient) => ingredient.echoes ?? []);
    assert.equal(new Set(echoes.map((echo) => echo.id)).size, echoes.length, spell.name);
    for (const echo of echoes) {
      assert.match(echo.ask, /[?.]$/, echo.id);
      for (const word of echo.hears ?? []) assert.match(word, /^[a-z ]+$/, `${echo.id}: ${word}`);
    }
  }
});

test('every ingredient of The Focus and The Sanctum has at least two questions that are always asked', () => {
  for (const spell of SPELLS.filter((entry) => entry.id !== 'app')) {
    for (const ingredient of spell.ingredients) {
      assert.ok(ingredient.echoes.filter((echo) => !echo.hears).length >= 2, `${spell.name}: ${ingredient.rune}`);
    }
  }
});

test('nothing is asked before there is an answer, and never in The Offering', () => {
  assert.equal(findEcho(flow('   '), 'flow'), null);
  assert.equal(findEcho({ spell: 'app', fields: { intent: 'photos' } }, 'intent'), null);
  assert.equal(findEcho(flow('photos'), 'no-such-rune'), null);
});

test('the first question follows what was said', () => {
  assert.deepEqual(pick(findEcho(flow('I add a photo of the plant'), 'flow')), ['flow-files', 'photo']);
  assert.deepEqual(pick(findEcho(flow('It emails me: one Email a week'), 'flow')), ['flow-message', 'email']);
  assert.deepEqual(pick(findEcho(flow('I tap it and it opens'), 'flow')), ['flow-end', null]);
});

test('an answer to an Echo can call up the next one', () => {
  const asked = flow('I tap it and it opens', { echoes: { 'flow-end': 'I get a notification' } });
  assert.equal(findEcho(asked, 'flow').id, 'flow-message');
});

test('a question stays until it is answered or skipped, even if a better one turns up', () => {
  const text = 'I add a photo';
  assert.equal(findEcho(flow(text), 'flow', 'flow-end').id, 'flow-end');
  assert.equal(findEcho(flow(text, { skipped: ['flow-end'] }), 'flow', 'flow-end').id, 'flow-files');
});

test('the conversation ends when every question was answered or skipped', () => {
  const done = flow('I tap it', { echoes: { 'flow-end': 'It moves' }, skipped: ['flow-undo'] });
  assert.equal(findEcho(done, 'flow'), null);
});

test('whole words only, and "no photos" is not about photos', () => {
  const words = ['ai', 'photo', 'photos'];
  for (const text of ['I said maintain it', 'No photos', 'without any photos', 'It doesn\'t matter, don\'t need photos', 'never a photo']) {
    assert.equal(findHeardWord(text, words), null, text);
  }
  assert.equal(findHeardWord('Ask the AI.', words), 'ai');
  assert.equal(findHeardWord('no sound, but photos', words), 'photos');
  assert.equal(findHeardWord('casino photos', words), 'photos'); // "no" must be a word of its own
});

function pick(echo) {
  return [echo.id, echo.heard];
}
