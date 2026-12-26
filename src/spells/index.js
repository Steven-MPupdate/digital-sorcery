/**
 * index.js: The list of spells the learner can choose from, and the shape every spell has.
 *
 * What it does:  Collects the three spells and finds one by its id.
 * Depends on:    src/spells/app-spell.js, feature-spell.js, personal-spell.js (data).
 * Used by:       src/incantation.js, src/echoes.js, src/storage.js, src/app.js and the tests.
 *
 * DEV NOTE: To add a spell: write a file like feature-spell.js, add it to SPELLS below, add the
 * file to APP_SHELL in sw.js, and add its name and runes to docs/GLOSSARY.md. The picker, the
 * cards, the Magic Circle and the prompt pick it up automatically.
 * Keep seven ingredients per spell: the Magic Circle is a seven-pointed star.
 * Keep every `id` stable: they are the keys used for saved drafts in localStorage.
 */

import { APP_SPELL } from './app-spell.js';
import { FEATURE_SPELL } from './feature-spell.js';
import { PERSONAL_SPELL } from './personal-spell.js';

/**
 * @typedef {import('../spellbook.js').Ingredient & { echoes?: Echo[] }} Ingredient
 *
 * @typedef {Object} Echo      A follow-up question that comes back from what the learner said.
 * @property {string}   id     Stable key, unique within the spell.
 * @property {string}   ask    The question.
 * @property {string[]} [hears] Words that call this Echo up. Left out = always asked.
 *
 * @typedef {Object} Spell
 * @property {string} id               Stable key (used in storage and tests).
 * @property {string} name             The mystical name.
 * @property {string} plain            The plain-English name (always shown beside it).
 * @property {string} pitch            One line that helps the learner choose.
 * @property {string} nameHint         Small note beside "Name your spell".
 * @property {string} namePlaceholder  Hint text inside the empty name box.
 * @property {Ingredient[]} ingredients  Seven of them; the weights sum to 100.
 * @property {readonly Object[]} examples  Finished examples (src/examples.js).
 * @property {string}   promptTitle    First word(s) of the prompt's title.
 * @property {string}   untitled       Title used when the learner gave no name.
 * @property {string}   filePrefix     Start of the download's file name.
 * @property {string[]} intro          Opening lines of the prompt.
 * @property {string}   notDecided     What the prompt says for an empty optional ingredient.
 * @property {string[]} agreement      The Working Agreement: the rules that close the prompt.
 * @property {Object}   counsel        This spell's own hints (see getCounsel in incantation.js).
 */

/** @type {readonly Spell[]} The first one is the default. */
export const SPELLS = Object.freeze([APP_SPELL, FEATURE_SPELL, PERSONAL_SPELL]);

/**
 * Find a spell by id. Anything unknown gives the default spell, so a bad caller or a tampered
 * saved value can never leave the page without one.
 * @param {unknown} id
 * @returns {Spell}
 */
export function getSpell(id) {
  return SPELLS.find((spell) => spell.id === id) ?? SPELLS[0];
}
