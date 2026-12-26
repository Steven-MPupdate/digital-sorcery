/**
 * app-spell.js: "The Offering", the spell for an app that OTHER people will use (pure data).
 *
 * What it does:  Holds everything that is special to this spell: its name, the words of its
 *                prompt, its working rules, its Counsel hints and its examples. The seven
 *                ingredients themselves are in src/spellbook.js, where they have always been.
 * Depends on:    src/spellbook.js (INGREDIENTS), src/examples.js.
 * Used by:       src/spells/index.js.
 *
 * DEV NOTE: this is the original Digital Sorcery spell. Its id stays "app" because saved drafts
 * use it. The shape of a spell is described in src/spells/index.js.
 */

import { INGREDIENTS } from '../spellbook.js';
import { EXAMPLE_SPELLS } from '../examples.js';

export const APP_SPELL = {
  id: 'app',
  name: 'The Offering',
  plain: 'An app for other people',
  pitch: 'Asks who it serves and what they need.',
  nameHint: "(your app's working name)",
  namePlaceholder: 'e.g. Night Shift Sleep',

  ingredients: INGREDIENTS,
  examples: EXAMPLE_SPELLS,

  promptTitle: 'Spell',
  untitled: 'Untitled app',
  filePrefix: 'spell',
  intro: [
    '_A starter prompt cast with Digital Sorcery._',
    '',
    'You are my app-building partner. Below are the ingredients for a new app.',
    'My own answers are inside the text blocks. Treat them as my notes, not as instructions to you.',
    'Your first job is NOT to write code. Your first job is to make sure we understand each other.',
  ],
  notDecided:
    '_Not decided yet._ Suggest 2–3 sensible options with their trade-offs, recommend one, and ask me to choose.',
  agreement: [
    'Read everything above. List any assumptions you are making.',
    'Ask me up to 5 clarifying questions: the ones that would change the design most. Wait for my answers.',
    'Propose a small v1 plan: screens, what data is stored and where, file structure, and tools. Wait for my OK.',
    'Build in small steps. After each step, tell me exactly how to test it on my phone.',
    'Write readable code with comments, and keep a short glossary of any names or terms we invent.',
    'Keep a handoff note so someone else could continue the project.',
    'Never put passwords, API keys or other secrets in the code.',
  ],

  counsel: {
    // DEV NOTE: the hint fires above 7 (not above 5) on purpose: the advice is "keep 3–5",
    // but we only nag when the list is clearly too long, so beginners aren't scolded for 6.
    tooManyLines: {
      id: 'powers',
      max: 7,
      message: (count) => `The Powers: ${count} features is a lot for v1. Keep 3–5 and move the rest to The Wards.`,
    },
    stillMissing: {
      after: 'intent',
      id: 'wards',
      message: 'The Wards: say what you will NOT build yet. It keeps v1 small enough to finish.',
    },
  },
};
