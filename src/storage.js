/**
 * storage.js: Saves and loads the learner's drafts on THEIR device only (localStorage).
 *                Each spell has a draft of its own, so changing spell never loses an answer.
 *
 * What it does:  Wraps localStorage so the app never crashes when storage is blocked
 *                (private mode, full disk, strict browser settings), and validates
 *                everything it reads back.
 * Depends on:    src/incantation.js (normalizeDraft) and src/spells/index.js for validation.
 * Used by:       src/app.js (and tests/e2e, which import DRAFT_KEY).
 *
 * DEV NOTE: Nothing here talks to a server. If a cloud save is added later (e.g. Supabase),
 * create a separate module and keep this one as the offline fallback.
 */

import { normalizeDraft, emptyDraft } from './incantation.js';
import { getSpell } from './spells/index.js';

/**
 * Storage keys. The version suffix lets us change the format later: a v2 app reads the
 * v1 key once, converts it, and saves under v2 (see DECISIONS D14).
 * DEV NOTE: DRAFT_KEY is the original app spell's key and keeps its name, so drafts saved before
 * there were three spells still open. The other spells add their id to it (see draftKey).
 */
export const DRAFT_KEY = 'digital-sorcery:draft:v1';
const SPELL_KEY = 'digital-sorcery:spell:v1';
const THEME_KEY = 'digital-sorcery:theme:v1';

// Drafts the browser refused to save (storage blocked or full), kept until the page closes.
// DEV NOTE: without this, switching spells would lose the answers in such a browser.
const unsavedDrafts = new Map(); // spell id → draft

/** The storage key of one spell's draft. */
export function draftKey(spellId) {
  const { id } = getSpell(spellId);
  return id === 'app' ? DRAFT_KEY : `digital-sorcery:draft-${id}:v1`;
}

/** Read the saved draft of a spell. Always returns a valid, cleaned draft for that spell. */
export function loadDraft(spellId) {
  const unsaved = unsavedDrafts.get(getSpell(spellId).id);
  if (unsaved) return unsaved;
  try {
    const raw = window.localStorage.getItem(draftKey(spellId));
    if (!raw) return emptyDraft(spellId);
    // SECURITY: the stored value is treated as untrusted: it is parsed, then rebuilt
    // field by field by normalizeDraft(), which drops unknown keys and unsafe characters.
    return normalizeDraft(JSON.parse(raw), spellId);
  } catch {
    return emptyDraft(spellId);
  }
}

/** Save a draft under its own spell. Returns false if the browser refused (the app keeps working anyway). */
export function saveDraft(draft) {
  const clean = normalizeDraft(draft);
  try {
    window.localStorage.setItem(draftKey(clean.spell), JSON.stringify(clean));
    unsavedDrafts.delete(clean.spell);
    return true;
  } catch {
    unsavedDrafts.set(clean.spell, clean);
    return false;
  }
}

/** Remove the saved draft of a spell. */
export function clearDraft(spellId) {
  unsavedDrafts.delete(getSpell(spellId).id);
  try {
    window.localStorage.removeItem(draftKey(spellId));
  } catch {
    /* storage unavailable: nothing to clear */
  }
}

/** Read which spell was open last. Unknown or missing values give the default spell. */
export function loadSpellId() {
  try {
    return getSpell(window.localStorage.getItem(SPELL_KEY)).id;
  } catch {
    return getSpell().id;
  }
}

/** Remember which spell is open. */
export function saveSpellId(spellId) {
  try {
    window.localStorage.setItem(SPELL_KEY, getSpell(spellId).id);
  } catch {
    /* ignore: the choice just won't persist */
  }
}

/** Read the saved theme. Only "dark" or "light" are accepted; anything else → "dark". */
export function loadTheme() {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/** Save the theme choice. */
export function saveTheme(theme) {
  try {
    window.localStorage.setItem(THEME_KEY, theme === 'light' ? 'light' : 'dark');
  } catch {
    /* ignore: theme just won't persist */
  }
}
