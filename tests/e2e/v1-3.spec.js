/**
 * v1-3.spec.js: Browser tests for the v1.3 round (Steven's asks of 2026-12-26).
 *
 * Covers: choosing between the three spells, a draft per spell, the Echoes (follow-up questions)
 * with Skip and bringing skipped ones back, the master prompt, and the star's four levels.
 * Depends on: playwright.config.js (servers), src/spells/index.js, src/storage.js (draftKey).
 */

import { test, expect } from '@playwright/test';
import { SPELLS, getSpell } from '../../src/spells/index.js';
import { draftKey } from '../../src/storage.js';

const FOCUS = getSpell('feature');
const SANCTUM = getSpell('personal');

/** Choose a spell by tapping its card. */
async function choose(page, spell) {
  await page.locator('.spell-option', { hasText: spell.name }).click();
  await expect(page.locator(`#spell-${spell.id}`)).toBeChecked();
}

/** Fill every ingredient of the spell on screen to `share` (0 to 1) of full credit. */
async function fillAll(page, spell, share) {
  for (const { id, fullAt } of spell.ingredients) await page.fill(`#field-${id}`, 'x'.repeat(Math.ceil(fullAt * share)));
}

/** The Echo questions showing under one ingredient, top to bottom. */
const echoesOf = (page, id) => page.locator(`.ingredient[data-id="${id}"] .echo:visible`);

test('the original spell opens first, and each spell shows its own seven runes', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#spell-app')).toBeChecked();
  for (const spell of SPELLS) {
    await choose(page, spell);
    await expect(page.locator('.ingredient .rune')).toHaveText(spell.ingredients.map((i) => i.rune));
    await expect(page.locator('#magic-circle .mc-rune')).toHaveCount(7);
    await expect(page.locator('#magic-circle .mc-chord')).toHaveCount(7);
    await expect(page.locator('#example-picker .chip')).toHaveCount(spell.examples.length);
  }
});

test('the picker works with the arrow keys', async ({ page }) => {
  await page.goto('/');
  await page.focus('#spell-app');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#spell-feature')).toBeChecked();
  await expect(page.locator('#field-spark')).toBeVisible();
});

test('switching spells keeps every answer, and a reload opens the last spell', async ({ page }) => {
  await page.goto('/');
  await page.fill('#field-intent', 'An app for my club');
  await choose(page, FOCUS); // straight away, before the 300ms save
  await page.fill('#field-spark', 'I want to see photos in order');
  await choose(page, getSpell('app'));
  await expect(page.locator('#field-intent')).toHaveValue('An app for my club');
  await choose(page, FOCUS);
  await expect(page.locator('#field-spark')).toHaveValue('I want to see photos in order');
  await page.reload();
  await expect(page.locator('#spell-feature')).toBeChecked();
  await expect(page.locator('#field-spark')).toHaveValue('I want to see photos in order');
});

test('switching spells keeps the answers even when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('storage blocked'); } });
  });
  await page.goto('/');
  await page.fill('#field-intent', 'Not saved, not lost');
  await choose(page, FOCUS);
  await page.fill('#field-spark', 'Me neither');
  await choose(page, getSpell('app'));
  await expect(page.locator('#field-intent')).toHaveValue('Not saved, not lost');
  page.once('dialog', (dialog) => dialog.accept());
  await page.click('#reset-btn');
  await choose(page, FOCUS);
  await expect(page.locator('#field-spark')).toHaveValue('Me neither');
  await choose(page, getSpell('app'));
  await expect(page.locator('#field-intent')).toHaveValue('');
});

test('a draft saved by an older version still opens', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((key) => {
    localStorage.clear();
    localStorage.setItem(key, JSON.stringify({ name: 'Old one', fields: { intent: 'Saved in October' } }));
  }, draftKey('app'));
  await page.reload();
  await expect(page.locator('#spell-name')).toHaveValue('Old one');
  await expect(page.locator('#field-intent')).toHaveValue('Saved in October');
});

test('clearing the circle clears only the spell on screen', async ({ page }) => {
  await page.goto('/');
  await page.fill('#field-intent', 'Keep this');
  await choose(page, SANCTUM);
  await page.fill('#field-desire', 'Clear this');
  page.once('dialog', (dialog) => {
    expect(dialog.message()).toContain(SANCTUM.name);
    dialog.accept();
  });
  await page.click('#reset-btn');
  await expect(page.locator('#field-desire')).toHaveValue('');
  await choose(page, getSpell('app'));
  await expect(page.locator('#field-intent')).toHaveValue('Keep this');
});

test('Echoes: one question at a time, following what was said, newest at the bottom', async ({ page }) => {
  await page.goto('/');
  await choose(page, FOCUS);
  await expect(echoesOf(page, 'flow')).toHaveCount(0);
  await page.fill('#field-flow', '1. I add a photo\n2. It shows up');
  await expect(echoesOf(page, 'flow')).toHaveCount(1);
  await expect(echoesOf(page, 'flow')).toContainText('You said "photo"');

  await page.fill('#echo-flow-files', 'From my camera. It sends me an email when it is saved.');
  await expect(echoesOf(page, 'flow')).toHaveCount(2);
  await expect(echoesOf(page, 'flow').first()).toContainText('photo');
  await expect(echoesOf(page, 'flow').last()).toContainText('You said "email"');
  await expect(page.locator('#echo-status')).toContainText('who gets it');
});

test('Echoes: Skip moves on, and skipped questions can come back', async ({ page }) => {
  await page.goto('/');
  await choose(page, SANCTUM);
  await page.fill('#field-bonds', 'A new song goes to the practice plan');
  const card = page.locator('.ingredient[data-id="bonds"]');
  await card.getByRole('button', { name: /^Skip/ }).click();
  await expect(page.locator('#echo-bonds-down')).toBeFocused();
  await card.getByRole('button', { name: /^Skip/ }).click();
  await expect(card.locator('.echo-end')).toBeFocused();
  await expect(echoesOf(page, 'bonds')).toHaveCount(0);

  await page.waitForTimeout(500); // let it save
  await page.reload();
  await expect(echoesOf(page, 'bonds')).toHaveCount(0); // still skipped
  await card.getByRole('button', { name: /skipped questions/ }).click();
  await expect(echoesOf(page, 'bonds')).toHaveCount(1);
  await expect(page.locator('#echo-bonds-apart')).toBeFocused();
});

test('Echoes: emptying a box you are typing in does not make it disappear', async ({ page }) => {
  await page.goto('/');
  await choose(page, FOCUS);
  await page.fill('#field-spark', 'See my plants grow');
  await page.fill('#echo-spark-moment', 'Ten photos');
  await expect(page.locator('#echo-spark-today')).toBeVisible();
  await page.focus('#echo-spark-moment');
  await page.fill('#echo-spark-moment', '');
  await page.waitForTimeout(900); // longer than the pause that reveals questions
  await expect(page.locator('#echo-spark-moment')).toBeVisible();
});

test('talking about users in The Sanctum turns the question back to you', async ({ page }) => {
  await page.goto('/');
  await choose(page, SANCTUM);
  await page.fill('#field-desire', 'A place where users can find my songs');
  await expect(echoesOf(page, 'desire')).toContainText('If nobody else ever saw it, what would you still want from it?');
});

test('The Focus casts a master prompt with the whole conversation in it', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await choose(page, FOCUS);
  await page.getByRole('button', { name: /Photo Timeline example/ }).click();
  await page.fill('#echo-spark-moment', 'I tapped Timeline and saw ten photos');
  await page.click('#cast-btn');
  await page.click('#copy-btn');
  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(prompt).toContain('# Master prompt: Photo Timeline');
  expect(prompt).toContain('**Follow-up:** Picture the first time it works.');
  expect(prompt).toContain('I tapped Timeline and saw ten photos');
  expect(prompt).toContain('one question at a time');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#download-btn')]);
  expect(download.suggestedFilename()).toBe('master-prompt-photo-timeline.md');

  await choose(page, SANCTUM); // an old prompt never stays on screen under another spell
  await expect(page.locator('#spell-output')).toBeHidden();
});

test('SECURITY: HTML typed into an Echo is shown as text and never runs', async ({ page }) => {
  await page.goto('/');
  await choose(page, FOCUS);
  await page.getByRole('button', { name: /Quick Undo example/ }).click();
  await page.fill('#echo-spark-moment', '<img src=x onerror="window.__xss=1">');
  await page.click('#cast-btn');
  await page.waitForTimeout(400);
  await page.reload();
  await page.click('#cast-btn');
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  await expect(page.locator('#spell-text img')).toHaveCount(0);
  await expect(page.locator('#spell-text')).toContainText('<img src=x');
});

test('the star: dark until every line connects, then four levels, each brighter than the last', async ({ page }) => {
  await page.goto('/');
  const star = page.locator('#magic-circle');
  const spell = getSpell('app');
  const light = () => page.locator('.mc-light').evaluate((el) => Number(getComputedStyle(el).opacity));
  await page.emulateMedia({ reducedMotion: 'reduce' }); // no slow breathing while we measure

  await fillAll(page, spell, 1);
  await page.fill('#field-proof', ''); // 90 out of 100, but one line is open
  await expect(star).toHaveAttribute('data-star', '0');

  let previous = -1;
  for (const [share, level] of [[0.6, '0'], [0.76, '1'], [0.86, '2'], [0.96, '3'], [1, '4']]) {
    await fillAll(page, spell, share);
    await expect(star).toHaveAttribute('data-star', level);
    await page.waitForTimeout(900); // the light fades in over 0.8s
    const now = await light();
    expect(now).toBeGreaterThan(previous);
    previous = now;
  }
  await expect(page.locator('#strength-text')).toContainText('100 / 100. The star is at full brightness.');
  await expect(page.locator('#circle-desc')).toContainText('level 4 of 4');

  await page.fill('#field-proof', 'x'); // a weaker answer dims it again
  await expect(star).toHaveAttribute('data-star', '2');
});

test('layout: the new parts fit a phone, also at 200% text size', async ({ page }) => {
  await page.goto('/');
  for (const spell of [FOCUS, SANCTUM]) {
    await choose(page, spell);
    for (const { id } of spell.ingredients) await page.fill(`#field-${id}`, 'A photo I share by email for free');
    await page.waitForTimeout(800);
    for (const size of ['100%', '200%']) {
      const sticking = await page.evaluate((fontSize) => {
        document.documentElement.style.fontSize = fontSize;
        const width = document.documentElement.clientWidth;
        const parts = [...document.querySelectorAll('.spell-option, .spell-option *, .echo, .echo *')];
        return parts.filter((el) => el.getBoundingClientRect().right > width + 1).length
          + Math.max(0, document.documentElement.scrollWidth - width);
      }, size);
      expect(sticking, `${spell.name} at ${size}`).toBe(0);
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
  }
});
