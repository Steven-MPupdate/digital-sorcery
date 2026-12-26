/**
 * echoes.js: The in-depth conversation. Picks the next follow-up question (pure logic, no DOM).
 *
 * What it does:  An "Echo" is a question that comes back from what the learner just said.
 *                findEcho() reads the answers to one ingredient and returns the next Echo to
 *                ask: first one that heard a word in them ("photo", "email", "AI"), then the
 *                ones that are always asked. One at a time, until nothing is left.
 * Depends on:    src/spells/index.js (the questions), src/incantation.js (draft + text helpers).
 * Used by:       src/echo-cards.js (shows them) and tests/unit/echoes.test.js.
 *
 * DEV NOTE: there is no AI here, on purpose (DECISIONS D28): no cost, no key, no account, works
 * offline, and no answer leaves the device. The cast prompt then asks the learner's own AI to
 * carry the conversation on, one question at a time.
 */

import { getSpell } from './spells/index.js';
import { normalizeDraft, hasContent, answerText, wordPattern } from './incantation.js';

// "No photos" is not about photos: skip a word when a "no" stands right before it.
const NEGATION = '(?<!(?<![\\p{L}\\p{N}_])(?:no|not|never|without|don[\'’]t|do not)\\s+(?:any\\s+|need\\s+|a\\s+)?)';

/**
 * The first of `words` that the text really mentions, or null.
 * @param {string}   text
 * @param {string[]} words
 * @returns {string | null}
 */
export function findHeardWord(text, words) {
  return words.find((word) => wordPattern(word, NEGATION).test(text)) ?? null;
}

/**
 * The next follow-up question for one ingredient.
 * @param {unknown} rawDraft       Any draft (normalized here).
 * @param {string}  ingredientId
 * @param {string}  [currentId]    The Echo on screen now. It stays until it is answered or
 *                                 skipped, so a question never changes while someone reads it.
 * @returns {{ id: string, ask: string, heard: string | null } | null}  heard: the word that
 *          called it up. Null when the ingredient is empty or every question has been asked.
 */
export function findEcho(rawDraft, ingredientId, currentId = '') {
  const draft = normalizeDraft(rawDraft);
  const ingredient = getSpell(draft.spell).ingredients.find((entry) => entry.id === ingredientId);
  if (!ingredient?.echoes || !hasContent(draft.fields[ingredientId])) return null;

  // Answers to earlier Echoes are listened to as well, so the conversation can go deeper.
  const text = answerText(draft, ingredient);
  const waiting = ingredient.echoes
    .filter((echo) => !hasContent(draft.echoes[echo.id]) && !draft.skipped.includes(echo.id))
    .map((echo) => ({ id: echo.id, ask: echo.ask, always: !echo.hears, heard: echo.hears ? findHeardWord(text, echo.hears) : null }))
    .filter((echo) => echo.always || echo.heard);

  const next = waiting.find((echo) => echo.id === currentId) ?? waiting[0];
  return next ? { id: next.id, ask: next.ask, heard: next.heard } : null;
}
