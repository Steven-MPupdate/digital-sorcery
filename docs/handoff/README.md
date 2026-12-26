# Handoff Guide: Picking Up Digital Sorcery Cold

## In one minute
- **What:** a free PWA that teaches people to start an app well: choose one of three spells (an app for
  others, one feature, your own project), answer seven "ingredients", cast them into a prompt, then iterate with an AI. Brand: Butler Builds / Mirror Path kit.
- **Stack:** plain HTML, CSS, JavaScript modules. No framework, no build step, no server.
- **Hosting:** Firebase Hosting at https://digitalsorcery.butlerbuilds.dev, published by hand on
  Steven's "deploy" (`docs/handoff/DEPLOY.md`). GitHub is only the code backup.
- **Data:** stays in the user's browser. No accounts, no tracking.

## Setup (laptop or cloud session)
```bash
npm ci                          # installs Playwright (test tool only)
npx playwright install chromium # first time only, if no browser is installed
npm start                       # preview at http://localhost:4173
npm test                        # unit + browser tests
npm run check:contrast          # brand colors pass WCAG AA
```
From a phone: use the Claude app (Claude Code) connected to this GitHub repo; it runs all of
the above in a cloud sandbox.

## Where to start reading
1. `CLAUDE.md`: the rules.
2. `docs/handoff/ARCHITECTURE.md`: how it fits together.
3. `src/spells/` and `src/spellbook.js`: the content (easiest place to make changes).
4. `docs/handoff/HANDOFF-LOG.md`: the latest state and open questions.

## Common tasks
| Task | Where |
|---|---|
| Change wording or questions | `src/spellbook.js` (The Offering), `src/spells/feature-spell.js` (The Focus), `src/spells/personal-spell.js` (The Sanctum) |
| Change the examples | `src/examples.js` |
| Add a follow-up question (Echo) | The `echoes` list of an ingredient in `src/spells/`. `hears` = the words that call it up; leave it out to always ask. |
| Add a spell | The steps at the top of `src/spells/index.js` |
| Change an ingredient | Same files. Keep seven per spell, with weights that sum to 100, then `docs/GLOSSARY.md` |
| Change when the star shines | `STAR_LEVELS` in `src/spellbook.js`; how bright: `[data-star]` in `src/styles/main.css` |
| Add or remove an AI app button (Portal) | `src/portals.js` + its host in `ALLOWED_PORTAL_HOSTS` (`tests/unit/portals.test.js`), then `docs/GLOSSARY.md` and `docs/REFERENCES.md`. Browser tests count from `PORTALS` automatically. |
| Change the generated prompt | Its words: `intro` and `agreement` in `src/spells/`. Its structure: `castSpell()` in `src/incantation.js` |
| Change colors/fonts | `src/styles/brand.css` only, then `npm run check:contrast` and `npm run og` (the share card is a committed picture) |
| Ship a change | Branch → PR → tests green → merge. Bump `CACHE_VERSION` in `sw.js` if app files changed; re-run `npm run og` if the brand or the share card changed. |
| Stress test | `docs/handoff/STRESS-TESTING.md` |
| Deploy / custom domain | `docs/handoff/DEPLOY.md` |
