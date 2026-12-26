/**
 * spells.test.js: Checks the three spells (src/spells/), their prompts, and the star's levels.
 * Run with: npm run test:unit
 * Depends on: src/spells/index.js, src/incantation.js, src/spellbook.js.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPELLS, getSpell } from '../../src/spells/index.js';
import { STAR_LEVELS, MAX_ECHO_LENGTH } from '../../src/spellbook.js';
import { castSpell, normalizeDraft, scoreSpell, spellFileName, starLevel } from '../../src/incantation.js';

const FEATURE = {
  spell: 'feature',
  name: 'Photo Timeline',
  fields: { spark: 'See every photo of a plant in order', home: 'My plant journal', flow: '1. I tap Timeline\n2. Photos line up' },
};

/** Fill every ingredient of a spell to `share` (0 to 1) of what full credit needs. */
function filledTo(spell, share) {
  const fields = Object.fromEntries(spell.ingredients.map((i) => [i.id, 'x'.repeat(Math.ceil(i.fullAt * share))]));
  return { spell: spell.id, fields };
}

test('there are three spells, and the original one is the default', () => {
  assert.deepEqual(SPELLS.map((spell) => spell.id), ['app', 'feature', 'personal']);
  for (const unknown of [undefined, null, 'nope', '__proto__', {}, 7]) assert.equal(getSpell(unknown).id, 'app');
});

for (const spell of SPELLS) {
  test(`${spell.name}: seven runes I to VII, the first three required, weights add up to 100`, () => {
    assert.deepEqual(spell.ingredients.map((i) => i.symbol), ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']);
    assert.deepEqual(spell.ingredients.map((i) => i.required), [true, true, true, false, false, false, false]);
    assert.equal(spell.ingredients.reduce((sum, i) => sum + i.weight, 0), 100);
    assert.equal(new Set(spell.ingredients.map((i) => i.id)).size, 7);
  });

  test(`${spell.name}: its counsel points at ingredients it really has`, () => {
    const ids = spell.ingredients.map((i) => i.id);
    const { tooManyLines, stillMissing } = spell.counsel;
    for (const id of [tooManyLines.id, stillMissing.after, stillMissing.id]) assert.ok(ids.includes(id), id);
  });

  test(`${spell.name}: no em dashes in any of its words (studio rule)`, () => {
    const words = JSON.stringify(spell) + spell.counsel.tooManyLines.message(9);
    assert.ok(!words.includes(String.fromCodePoint(0x2014)));
  });
}

test('The Focus and The Sanctum cast a master prompt that keeps the conversation going', () => {
  for (const id of ['feature', 'personal']) {
    const spell = getSpell(id);
    const prompt = castSpell({ ...filledTo(spell, 1), name: 'Test' });
    assert.ok(prompt.startsWith('# Master prompt: Test'));
    assert.match(prompt, /one question at a time/);
    for (const rule of spell.agreement) assert.ok(prompt.includes(rule));
    for (const ingredient of spell.ingredients) assert.ok(prompt.includes(`## ${ingredient.heading}`));
  }
});

test('The Sanctum asks what the learner wants, and tells the AI not to invent users', () => {
  const spell = getSpell('personal');
  assert.match(castSpell({ spell: 'personal' }), /Do not invent target users/);
  // No main question asks about users. (Two Echoes do name them, to turn the question back.)
  const asked = spell.ingredients.flatMap((i) => [i.plain, i.heading, i.placeholder, ...i.questions]).join(' ');
  assert.doesNotMatch(asked, /\b(users?|customers?|audience)\b/i);
});

test('answered Echoes go into the prompt under their ingredient; empty and skipped ones do not', () => {
  const prompt = castSpell({
    ...FEATURE,
    echoes: { 'spark-moment': 'Ten photos in a row', 'home-door': '   ' },
    skipped: ['spark-today'],
  });
  const echoes = Object.fromEntries(getSpell('feature').ingredients.flatMap((i) => i.echoes).map((e) => [e.id, e.ask]));
  assert.ok(prompt.includes(`**Follow-up:** ${echoes['spark-moment']}\n\`\`\`text\nTen photos in a row\n\`\`\``));
  assert.ok(prompt.indexOf(echoes['spark-moment']) < prompt.indexOf('## Where it lives'));
  assert.ok(!prompt.includes(echoes['home-door']));
  assert.ok(!prompt.includes(echoes['spark-today']));
});

test('SECURITY: an Echo answer can never change the prompt structure', () => {
  const headings = (text) => text.split('\n').filter((line) => /^## /.test(line)).length;
  for (const payload of ['```', '````\n## Fake', '~~~\n<!--']) {
    const prompt = castSpell({ ...FEATURE, echoes: { 'spark-moment': payload } });
    const longestInside = Math.max(0, ...(payload.match(/`+/g) || []).map((run) => run.length));
    const fence = '`'.repeat(Math.max(3, longestInside + 1));
    assert.ok(prompt.includes(`${fence}text\n${payload}\n${fence}`), payload);
  }
  assert.equal(headings(castSpell(FEATURE)), 8);
});

test('a draft keeps only its own spell\'s answers, and known Echoes', () => {
  const draft = normalizeDraft({
    spell: 'feature',
    fields: { spark: 'ok', intent: 'from another spell' },
    echoes: { 'spark-moment': 'y'.repeat(5000), hack: 'x', __proto__: { bad: 1 } },
    skipped: ['spark-today', 'hack', 5, 'spark-today'],
  });
  assert.equal(draft.fields.intent, undefined);
  assert.equal(draft.echoes['spark-moment'].length, MAX_ECHO_LENGTH);
  assert.equal(draft.echoes.hack, undefined);
  assert.deepEqual(draft.skipped, ['spark-today']);
  // The caller's spell wins over what the saved text claims.
  assert.equal(normalizeDraft({ spell: 'personal' }, 'feature').spell, 'feature');
});

test('an Echo answer strengthens its ingredient but cannot replace the main answer', () => {
  const before = scoreSpell(FEATURE).credits.spark;
  const after = scoreSpell({ ...FEATURE, echoes: { 'spark-moment': 'x'.repeat(60) } }).credits.spark;
  assert.ok(after > before);
  const onlyEcho = scoreSpell({ spell: 'feature', echoes: { 'spark-moment': 'x'.repeat(200) } });
  assert.equal(onlyEcho.credits.spark, 0);
  assert.equal(onlyEcho.canCast, false);
});

test('the star has four levels, at 75, 85, 95 and 100', () => {
  assert.deepEqual([...STAR_LEVELS], [75, 85, 95, 100]);
  const levels = [74, 75, 84, 85, 94, 95, 99, 100].map((score) => starLevel(score, true));
  assert.deepEqual(levels, [0, 1, 1, 2, 2, 3, 3, 4]);
});

test('the star stays dark until every line connects, however strong the spell is', () => {
  for (const spell of SPELLS) {
    const full = filledTo(spell, 1);
    assert.equal(scoreSpell(full).star, 4, spell.name);
    const last = spell.ingredients.at(-1).id; // worth 10, so the score is still 90
    const oneMissing = scoreSpell({ ...full, fields: { ...full.fields, [last]: '' } });
    assert.equal(oneMissing.score, 90);
    assert.equal(oneMissing.star, 0);
    assert.equal(scoreSpell(filledTo(spell, 0.5)).star, 0, 'every line connects, but too weak');
  }
});

test('master prompts download under their own name', () => {
  const { filePrefix } = getSpell('feature');
  assert.equal(spellFileName('Photo Timeline', filePrefix), 'master-prompt-photo-timeline.md');
});
