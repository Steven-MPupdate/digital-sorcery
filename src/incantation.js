/**
 * incantation.js: The brain of the app. Pure functions only (no DOM, no storage).
 *
 * What it does:  1. Cleans and validates a draft (the learner's answers).
 *                2. Scores "Spell Strength" (0–100) and decides if the spell can be cast.
 *                3. Gives "Counsel": teaching hints about weak answers.
 *                4. Casts the spell: turns the draft into a Markdown prompt.
 * Depends on:    src/spells/index.js (the three spells), src/spellbook.js (caps, star levels).
 * Used by:       src/app.js (UI), src/echoes.js, src/storage.js and tests/unit/.
 *
 * DEV NOTE: Keeping this file free of DOM code means it can be tested in Node with no
 * browser, and the same logic could later run in a server function or another app.
 * DEV NOTE: Every public function accepts ANY value and normalizes it first, so a bad
 * caller can never make them throw.
 */

import { MAX_ECHO_LENGTH, MAX_FIELD_LENGTH, MAX_NAME_LENGTH, STAR_LEVELS } from './spellbook.js';
import { getSpell } from './spells/index.js';

/* ------------------------------------------------------------------ */
/* 1. Cleaning                                                         */
/* ------------------------------------------------------------------ */

/**
 * Build a regex character class from hex code point ranges.
 * DEV NOTE: Written with numbers on purpose. Typing invisible characters straight into
 * source code is the very trick we defend against, so the file stays plain ASCII here.
 */
function charClass(ranges, flags) {
  const escape = (hex) => '\\' + 'u' + hex.padStart(4, '0');
  const body = ranges.map(([from, to]) => (to ? `${escape(from)}-${escape(to)}` : escape(from))).join('');
  return new RegExp(`[${body}]`, flags);
}

// SECURITY: Characters stripped from all input.
//  - C0 control chars except tab and newline; DEL and C1 control chars.
//  - Soft hyphen (00AD) and Mongolian vowel separator (180E): invisible.
//  - Zero-width space (200B), word joiner and invisible operators (2060-2064), BOM (FEFF):
//    invisible characters that can hide or split words.
//  - Bidi overrides/isolates (202A-202E, 2066-2069): make text display in a different order
//    than it really is ("Trojan Source"), which could hide instructions in a copied prompt.
// DEV NOTE: Zero-width joiner (200D) and non-joiner (200C) are KEPT: emoji sequences and
// languages like Persian need them. They just never count as real content (see below).
const UNSAFE_CHARS = charClass([
  ['0', '8'], ['B', 'C'], ['E', '1F'], ['7F', '9F'],
  ['AD'], ['180E'], ['200B'], ['2060', '2064'], ['FEFF'],
  ['202A', '202E'], ['2066', '2069'],
], 'g');

// Unicode line/paragraph separators (2028, 2029) become normal newlines.
const UNICODE_NEWLINES = charClass([['2028', '2029']], 'g');

// Characters that look like text to a computer but are blank to a person
// (Hangul fillers, Braille blank, joiners, direction marks). Ignored when deciding
// whether an answer has real content.
const BLANK_LOOKALIKES = charClass([
  ['115F', '1160'], ['3164'], ['FFA0'], ['2800'], ['200C', '200F'],
], 'g');

/**
 * Turn any value into a safe, length-limited string.
 * @param {unknown} value  Anything (user input or parsed JSON).
 * @param {number}  max    Maximum length to keep.
 * @returns {string}
 */
export function cleanText(value, max = MAX_FIELD_LENGTH) {
  if (typeof value !== 'string') return '';
  let text = value
    .replace(/\r\n?/g, '\n') // Windows/old-Mac line endings → \n
    .replace(UNICODE_NEWLINES, '\n')
    .replace(UNSAFE_CHARS, '')
    .slice(0, max);
  // DEV NOTE: slicing can cut an emoji in half (a lone "high surrogate"). Drop it.
  const last = text.charCodeAt(text.length - 1);
  if (last >= 0xd800 && last <= 0xdbff) text = text.slice(0, -1);
  return text;
}

/**
 * Does this text contain anything a person could actually read?
 * (A letter, number, symbol or punctuation mark: not just spaces or invisible marks.)
 */
export function hasContent(text) {
  return /[\p{L}\p{N}\p{S}\p{P}]/u.test(String(text).replace(BLANK_LOOKALIKES, ''));
}

/** Read a key only if the object really has it. SECURITY: ignores a polluted prototype. */
function ownValue(object, key) {
  return Object.hasOwn(object, key) ? object[key] : undefined;
}

/** Any value → a plain object to read from (an empty one if it wasn't an object). */
function asObject(value) {
  return value && typeof value === 'object' ? value : {};
}

/**
 * @typedef {Object} Draft
 * @property {string} spell                   Which spell it is for (an id from src/spells/index.js).
 * @property {string} name                    The spell's name.
 * @property {Record<string, string>} fields  One answer per ingredient id.
 * @property {Record<string, string>} echoes  One answer per Echo (follow-up question) id.
 * @property {string[]} skipped               Ids of the Echoes the learner skipped.
 */

/**
 * Build a clean draft from untrusted data (e.g. something read back from localStorage).
 * Only known keys are copied, so unexpected keys like "__proto__" are ignored.
 *
 * @param {unknown} raw
 * @param {string}  [spellId]  Which spell the draft must be for. Left out = the draft says so.
 * @returns {Draft}
 */
export function normalizeDraft(raw, spellId) {
  const source = asObject(raw);
  const spell = getSpell(spellId ?? ownValue(source, 'spell'));
  const rawFields = asObject(ownValue(source, 'fields'));
  const rawEchoes = asObject(ownValue(source, 'echoes'));
  const rawSkipped = ownValue(source, 'skipped');

  const fields = {};
  const echoes = {};
  const skipped = [];
  for (const ingredient of spell.ingredients) {
    fields[ingredient.id] = cleanText(ownValue(rawFields, ingredient.id), MAX_FIELD_LENGTH);
    for (const { id } of ingredient.echoes ?? []) {
      echoes[id] = cleanText(ownValue(rawEchoes, id), MAX_ECHO_LENGTH);
      if (Array.isArray(rawSkipped) && rawSkipped.includes(id)) skipped.push(id);
    }
  }

  // DEV NOTE: The name is a single line: fold any newlines into spaces.
  const name = cleanText(ownValue(source, 'name'), MAX_NAME_LENGTH).replace(/\n+/g, ' ');
  return { spell: spell.id, name, fields, echoes, skipped };
}

/** An empty draft. */
export function emptyDraft(spellId) {
  return normalizeDraft({}, spellId);
}

/** Everything the learner said about one ingredient: the answer, then the Echo answers. */
export function answerText(draft, ingredient) {
  const parts = [draft.fields[ingredient.id], ...(ingredient.echoes ?? []).map((echo) => draft.echoes[echo.id])];
  return parts.filter((part) => hasContent(part)).join('\n');
}

/* ------------------------------------------------------------------ */
/* 2. Spell Strength                                                   */
/* ------------------------------------------------------------------ */

/**
 * How much credit (0–1) an answer earns.
 * Any real content earns at least 30%; full credit at `fullAt` characters.
 * DEV NOTE: Length is a rough proxy for detail. It is a nudge, not a grade (see DECISIONS D11).
 */
export function ingredientCredit(text, fullAt) {
  if (!hasContent(text)) return 0;
  const length = text.trim().length;
  return Math.min(1, Math.max(0.3, length / fullAt));
}

/**
 * How bright the star is: 0 (not shining) to 4 (full brightness).
 * It only shines once every line of the star connects, and then follows STAR_LEVELS.
 */
export function starLevel(score, everyLineConnects) {
  if (!everyLineConnects) return 0;
  return STAR_LEVELS.filter((needed) => score >= needed).length;
}

/**
 * Score a draft.
 * @param {unknown} rawDraft  Any draft (normalized here).
 * @returns {{ score: number, filled: string[], missingRequired: string[], canCast: boolean,
 *             credits: Record<string, number>, everyLineConnects: boolean, star: number }}
 *          credits: 0 to 1 per ingredient id (lights the Magic Circle). star: 0 to 4, see starLevel.
 */
export function scoreSpell(rawDraft) {
  const draft = normalizeDraft(rawDraft);
  const { ingredients } = getSpell(draft.spell);
  let total = 0;
  const filled = [];
  const missingRequired = [];
  const credits = {};

  for (const ingredient of ingredients) {
    // Echo answers add detail to an ingredient, but can't stand in for its main answer.
    const answered = hasContent(draft.fields[ingredient.id]);
    const credit = answered ? ingredientCredit(answerText(draft, ingredient), ingredient.fullAt) : 0;
    credits[ingredient.id] = credit;
    total += credit * ingredient.weight;
    if (credit > 0) filled.push(ingredient.id);
    else if (ingredient.required) missingRequired.push(ingredient.id);
  }

  const score = Math.round(total);
  const everyLineConnects = filled.length === ingredients.length;
  return {
    score,
    filled,
    missingRequired,
    canCast: missingRequired.length === 0,
    credits,
    everyLineConnects,
    star: starLevel(score, everyLineConnects),
  };
}

/* ------------------------------------------------------------------ */
/* 3. Counsel (teaching hints)                                         */
/* ------------------------------------------------------------------ */

// Words that usually mean "I haven't decided". Matched as whole words, case-insensitive.
const VAGUE_WORDS = ['whatever', 'everything', 'anything', 'everyone', 'anyone', 'stuff', 'etc', 'best', 'tbd'];

/**
 * A pattern that finds `word` as a whole word, in any case.
 * DEV NOTE: Unicode-aware on purpose. The usual \b treats letters like "ä" as a word break,
 * so "beständig" would wrongly match "best".
 * @param {string} word      Plain letters and spaces only (it goes into the pattern as it is).
 * @param {string} [before]  Extra condition on what stands before the word (see echoes.js).
 */
export function wordPattern(word, before = '') {
  return new RegExp(`${before}(?<![\\p{L}\\p{N}_])${word}(?![\\p{L}\\p{N}_])`, 'iu');
}

const VAGUE_PATTERNS = VAGUE_WORDS.map((word) => ({ word, pattern: wordPattern(word) }));

/** How many lines of this text say something. */
function countLines(text) {
  return text.split('\n').filter((line) => hasContent(line)).length;
}

/**
 * Teaching hints for the current draft. Each hint points at one ingredient.
 * @param {unknown} rawDraft  Any draft (normalized here).
 * @returns {{ id: string, message: string }[]}
 */
export function getCounsel(rawDraft) {
  const draft = normalizeDraft(rawDraft);
  const { ingredients, counsel } = getSpell(draft.spell);
  const hints = [];

  for (const ingredient of ingredients) {
    // Joiners are removed only for this check, so "what<joiner>ever" is still caught.
    const text = answerText(draft, ingredient).replace(BLANK_LOOKALIKES, '');
    const vague = VAGUE_PATTERNS.find(({ pattern }) => pattern.test(text));
    if (vague) {
      hints.push({
        id: ingredient.id,
        message: `${ingredient.rune}: "${vague.word}" is vague. Name something specific so the AI doesn't guess.`,
      });
    }
  }

  // The spell's own two hints (their words are in src/spells/).
  const { tooManyLines, stillMissing } = counsel;
  const lineCount = countLines(draft.fields[tooManyLines.id]);
  if (lineCount > tooManyLines.max) {
    hints.push({ id: tooManyLines.id, message: tooManyLines.message(lineCount) });
  }
  if (hasContent(draft.fields[stillMissing.after]) && !hasContent(draft.fields[stillMissing.id])) {
    hints.push({ id: stillMissing.id, message: stillMissing.message });
  }

  return hints;
}

/* ------------------------------------------------------------------ */
/* 4. Casting                                                          */
/* ------------------------------------------------------------------ */

/**
 * Wrap a learner's answer in a Markdown code fence so nothing inside it can change the
 * structure of the prompt (fake headings, unclosed fences, HTML comments, quotes…).
 * SECURITY: the fence is always longer than the longest run of backticks in the text,
 * so the text can never close it early. This also keeps "my answers" clearly separate
 * from "instructions" for the AI reading the prompt.
 */
export function fenceAnswer(text) {
  const longestRun = Math.max(0, ...(text.match(/`+/g) || []).map((run) => run.length));
  const fence = '`'.repeat(Math.max(3, longestRun + 1));
  return `${fence}text\n${text}\n${fence}`;
}

/** Make the one-line spell name safe to use inside the title heading. */
function safeTitle(name, untitled) {
  // A leading "#" would read as a bigger heading; escape it. Newlines are already removed.
  return name.trim().replace(/^#/, '\\#') || untitled;
}

/**
 * The part of the prompt about one ingredient: the answer, then each answered Echo with its
 * question. SECURITY: the questions are our own words (src/spells/); only answers are fenced.
 */
function ingredientSection(draft, ingredient, notDecided) {
  const answer = draft.fields[ingredient.id].trim();
  const lines = [`## ${ingredient.heading}`, hasContent(answer) ? fenceAnswer(answer) : notDecided, ''];
  for (const echo of ingredient.echoes ?? []) {
    const echoAnswer = draft.echoes[echo.id].trim();
    if (hasContent(echoAnswer)) lines.push(`**Follow-up:** ${echo.ask}`, fenceAnswer(echoAnswer), '');
  }
  return lines;
}

/**
 * Turn a draft into the Markdown prompt.
 * @param {unknown} rawDraft  Any draft (normalized here).
 * @returns {string}
 */
export function castSpell(rawDraft) {
  const draft = normalizeDraft(rawDraft);
  const spell = getSpell(draft.spell);
  return [
    `# ${spell.promptTitle}: ${safeTitle(draft.name, spell.untitled)}`,
    '',
    ...spell.intro,
    '',
    ...spell.ingredients.flatMap((ingredient) => ingredientSection(draft, ingredient, spell.notDecided)),
    '## How we will work together',
    ...spell.agreement.map((rule, index) => `${index + 1}. ${rule}`),
  ].join('\n') + '\n';
}

/**
 * Make a safe file name for downloading the spell, e.g. "spell-night-shift-sleep.md".
 * `prefix` comes from the spell (src/spells/), never from the learner.
 * SECURITY: only a-z, 0-9 and dashes survive, so no paths or odd characters.
 * DEV NOTE: Names in non-Latin scripts (Arabic, Chinese…) become "spell-untitled.md".
 */
export function spellFileName(name, prefix = 'spell') {
  const slug = cleanText(name, MAX_NAME_LENGTH)
    .normalize('NFKD')            // "é" → "e" + accent mark
    .replace(/\p{M}/gu, '')       // drop the accent marks
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)                 // cut first, THEN trim dashes, so it never ends in "-"
    .replace(/^-+|-+$/g, '');
  return `${prefix}-${slug || 'untitled'}.md`;
}
