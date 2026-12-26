/**
 * echo-cards.js: Shows the Echoes (follow-up questions) under each ingredient's answer.
 *
 * What it does:  Builds one hidden box per Echo inside an ingredient card, then reveals them one
 *                at a time as the learner answers, like a conversation. Handles "Skip", and
 *                bringing skipped questions back.
 * Depends on:    src/echoes.js (which question comes next), src/incantation.js, src/spellbook.js,
 *                #echo-template in index.html.
 * Used by:       src/app.js, which owns the draft and calls refreshEchoes() after typing pauses.
 *
 * DEV NOTE: like the ingredient boxes, the Echo boxes ARE the state: readEchoes() collects them.
 * SECURITY: every text is written with textContent or .value, never innerHTML.
 */

import { MAX_ECHO_LENGTH } from './spellbook.js';
import { hasContent } from './incantation.js';
import { findEcho } from './echoes.js';

/** Echo id → { root, textarea, heard } for the spell on screen. */
const boxes = new Map();
/** Ingredient id → { list, end, again, echoIds, currentId } for the spell on screen. */
const threads = new Map();
/** Ids of the Echoes the learner skipped. */
const skipped = new Set();

/** Forget every box (called before another spell is drawn). */
export function clearEchoes() {
  boxes.clear();
  threads.clear();
  skipped.clear();
}

/**
 * Build the (hidden) Echo boxes of one ingredient inside its card.
 * @param {HTMLElement} container  The card's .echoes element.
 * @param {import('./spells/index.js').Ingredient} ingredient
 * @param {() => void} onChange    Called after a skip, so app.js can save and redraw.
 */
export function buildEchoes(container, ingredient, onChange) {
  if (!ingredient.echoes?.length) return;
  container.hidden = false;
  const list = container.querySelector('.echo-list');
  const again = container.querySelector('.echo-again');
  threads.set(ingredient.id, {
    list,
    end: container.querySelector('.echo-end'),
    again,
    echoIds: ingredient.echoes.map((echo) => echo.id),
    currentId: '',
  });

  for (const echo of ingredient.echoes) list.append(buildBox(echo, ingredient, onChange));
  again.setAttribute('aria-label', `Ask the skipped questions of ${ingredient.rune} again`);
  again.addEventListener('click', () => {
    for (const echo of ingredient.echoes) skipped.delete(echo.id);
    onChange();
    focusCurrent(ingredient.id);
  });
}

function buildBox(echo, ingredient, onChange) {
  const root = document.querySelector('#echo-template').content.firstElementChild.cloneNode(true);
  const textarea = root.querySelector('textarea');
  const label = root.querySelector('.echo-ask');
  const skip = root.querySelector('.echo-skip');

  root.dataset.echo = echo.id;
  textarea.id = `echo-${echo.id}`;
  textarea.maxLength = MAX_ECHO_LENGTH;
  label.htmlFor = textarea.id;
  label.textContent = echo.ask;
  // Visible text first (voice control reads it), which question for screen readers only.
  skip.setAttribute('aria-label', `Skip this question: ${echo.ask}`);
  skip.addEventListener('click', () => {
    skipped.add(echo.id);
    onChange();
    focusCurrent(ingredient.id);
  });

  boxes.set(echo.id, { root, textarea, heard: root.querySelector('.echo-heard'), skip });
  return root;
}

/** Put the cursor in the question that is waiting now, or on the closing line if none is. */
function focusCurrent(ingredientId) {
  const thread = threads.get(ingredientId);
  const target = thread.currentId ? boxes.get(thread.currentId).textarea : thread.end;
  target.focus();
}

/** What the learner answered and skipped: the `echoes` and `skipped` parts of a draft. */
export function readEchoes() {
  const echoes = {};
  for (const [id, box] of boxes) echoes[id] = box.textarea.value;
  return { echoes, skipped: [...skipped] };
}

/** Put a draft's Echo answers into the boxes. Call refreshEchoes() after this. */
export function writeEchoes(draft) {
  skipped.clear();
  for (const id of draft.skipped) skipped.add(id);
  for (const [id, box] of boxes) box.textarea.value = draft.echoes[id] ?? '';
  for (const thread of threads.values()) thread.currentId = '';
}

/**
 * Show the answered Echoes and the next waiting one under every ingredient.
 * @param {import('./incantation.js').Draft} draft
 * @returns {string} the question that was just revealed ('' if none), for screen readers.
 */
export function refreshEchoes(draft) {
  let revealed = '';
  for (const [ingredientId, thread] of threads) {
    const next = findEcho(draft, ingredientId, thread.currentId);
    if (next && next.id !== thread.currentId) revealed = next.ask;
    thread.currentId = next?.id ?? '';

    for (const id of thread.echoIds) showBox(thread, id, draft, next);
    const started = hasContent(draft.fields[ingredientId]);
    const wasSkipped = thread.echoIds.some((id) => skipped.has(id));
    thread.end.hidden = !started || Boolean(next);
    thread.again.hidden = !started || Boolean(next) || !wasSkipped;
  }
  return revealed;
}

function showBox(thread, id, draft, next) {
  const box = boxes.get(id);
  const isNext = next?.id === id;
  const isAnswered = hasContent(draft.echoes[id]);
  // DEV NOTE: a box the learner is typing in never disappears, even while it is empty.
  const isInUse = box.root.contains(document.activeElement) && !skipped.has(id);
  const show = isNext || isAnswered || isInUse;

  // A new question goes to the bottom, below everything already said.
  if (show && box.root.hidden) thread.list.append(box.root);
  box.root.hidden = !show;
  box.skip.hidden = isAnswered;
  if (isNext) box.heard.textContent = next.heard ? `You said "${next.heard}"` : '';
}
