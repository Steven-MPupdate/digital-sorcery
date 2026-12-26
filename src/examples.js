/**
 * examples.js: Finished example spells for each kind of spell (pure data, no logic).
 *
 * What it does:  Gives learners worked examples to copy from. The chips under "Name your spell"
 *                fill in an example's name and ingredients I to III; the "See Examples" pop-up
 *                shows all seven ingredients of each one.
 * Depends on:    nothing (the field keys match the ingredient ids of the spell they belong to).
 * Used by:       src/spells/*.js (each spell names its own list), which src/app.js shows
 *                (renderExamplePicker, renderExamples); tests/unit/examples.test.js.
 *
 * DEV NOTE: The examples are made up on purpose (no real restaurant, prices or people), so they
 * never go out of date or promise anything. Every example fills every ingredient, so the pop-up
 * shows a complete spell; tests/unit/examples.test.js checks that.
 */

/**
 * @typedef {Object} ExampleSpell
 * @property {string} id      Stable key (used in tests and on the buttons).
 * @property {string} name    The spell name.
 * @property {string} pitch   One line shown under the name in the pop-up.
 * @property {Record<string, string>} fields  One answer per ingredient id.
 */

/** Freeze a list of examples, so no other code can change them while the app runs. */
function freezeExamples(examples) {
  return Object.freeze(examples.map((example) => Object.freeze({ ...example, fields: Object.freeze({ ...example.fields }) })));
}

/** Examples for The Offering (src/spells/app-spell.js). @type {readonly ExampleSpell[]} */
export const EXAMPLE_SPELLS = freezeExamples([
  {
    id: 'local-bites',
    name: 'Local Bites',
    pitch: 'A meal chooser for one local restaurant that suggests the top three orders.',
    fields: {
      intent: 'A meal chooser for one local restaurant: answer three quick questions and get the top three orders to try, so nobody stands at the counter stuck on a long menu.',
      summoned: 'First-time and regular customers of one restaurant, on their phones while waiting in line, deciding in under a minute. Not tech experts.',
      powers: '1. Ask three quick questions: how hungry, budget, any diet needs\n2. Show the top three orders that match, with prices\n3. One tap shows the chosen order big enough to show the cashier',
      wards: 'No online ordering or payments, no accounts, no reviews or ratings.',
      tools: 'Installable PWA, plain HTML/CSS/JS, the menu kept in one data file the owner can edit, hosted free on Firebase Hosting.',
      laws: 'Works on iPhone, Android and tablet. Prices and dishes come only from the menu file, never made up. Readable code with comments.',
      proof: 'A first-time customer answers the three questions and sees three orders within their budget in under 30 seconds.',
    },
  },
  {
    id: 'night-shift-sleep',
    name: 'Night Shift Sleep',
    pitch: 'A sleep routine tracker for nurses who work nights.',
    fields: {
      intent: 'A habit tracker that helps night-shift nurses keep a sleep routine, because normal apps assume a 9-to-5 day.',
      summoned: 'Busy nurses aged 25 to 50, on their phones during short breaks, low patience for setup.',
      powers: '1. Log sleep in two taps\n2. See a weekly chart\n3. Get one gentle reminder before shift',
      wards: 'No accounts, no payments, no social sharing, no smartwatch app.',
      tools: 'Installable PWA, plain HTML/CSS/JS, data saved on the device only, hosted free.',
      laws: 'Works on iPhone, Android and tablet. No secrets in the code. Test every feature.',
      proof: 'A new user can install it, log a night of sleep and see it on the chart in under one minute, offline.',
    },
  },
  {
    id: 'plant-pal',
    name: 'Plant Pal',
    pitch: 'Watering reminders for people who keep forgetting their houseplants.',
    fields: {
      intent: 'Reminds busy plant owners which houseplants need water today, so plants stop dying from guesswork.',
      summoned: 'Renters with 3 to 15 houseplants, checking their phone at home in the morning. Not plant experts.',
      powers: '1. Add a plant with a photo and how often it needs water\n2. See today\'s list of plants to water\n3. Tap a plant to mark it watered',
      wards: 'No plant identification by camera, no social feed, no shop.',
      tools: 'Installable PWA, plain HTML/CSS/JS, plants and photos saved on the device only, hosted free.',
      laws: 'Works on iPhone, Android and tablet. Plain words, no plant jargon. Write tests for each feature.',
      proof: 'A new user adds two plants and sees tomorrow\'s watering list in under two minutes, offline.',
    },
  },
]);

/** Examples for The Focus (src/spells/feature-spell.js). @type {readonly ExampleSpell[]} */
export const FEATURE_EXAMPLES = freezeExamples([
  {
    id: 'photo-timeline',
    name: 'Photo Timeline',
    pitch: 'One feature of a plant journal: every photo of a plant, in order.',
    fields: {
      spark: 'I want to see every photo of one plant side by side, oldest to newest, so I can tell if it is really growing.',
      home: 'In my plant journal: plain HTML and JavaScript, photos saved on the phone. It opens from a plant\'s own page.',
      flow: '1. I open a plant and tap Timeline\n2. Its photos line up with their dates, oldest first\n3. I tap two photos and they open side by side\n4. I go back and the plant is where I left it',
      face: 'Quiet and dark, so the photos do the talking. Same fonts as the rest of the app. One row I can swipe with my thumb.',
      memory: 'Nothing new. It uses the photos and dates the app already keeps on my phone.',
      wards: 'Adding, deleting and watering plants stay exactly as they are. No photo editing, no sharing.',
      proof: 'I open a plant with ten photos, swipe from first to last without waiting, and compare two, in under 20 seconds.',
    },
  },
  {
    id: 'quick-undo',
    name: 'Quick Undo',
    pitch: 'One feature of a shopping list: take back the last thing you deleted.',
    fields: {
      spark: 'I want to take back the last thing I deleted from my shopping list, because I keep swiping away the wrong item in the store.',
      home: 'In my shopping list, a small web app saved on my phone. It shows up at the bottom of the list screen.',
      flow: '1. I swipe an item away\n2. A bar says the item is gone, with an Undo button\n3. I tap Undo and the item is back in the same place\n4. The bar leaves by itself after ten seconds',
      face: 'Small and calm. One line of text and one button, big enough for a thumb, just above the edge of the screen.',
      memory: 'Only the last item I removed, until the bar goes away. Nothing is sent anywhere.',
      wards: 'Adding, sorting and ticking items stay as they are. No history screen and no trash folder.',
      proof: 'I delete the wrong item with one hand, tap Undo, and it is back where it was within two seconds.',
    },
  },
]);

/** Examples for The Sanctum (src/spells/personal-spell.js). @type {readonly ExampleSpell[]} */
export const PERSONAL_EXAMPLES = freezeExamples([
  {
    id: 'music-room',
    name: 'The Music Room',
    pitch: 'One place for a hobby: songs, recordings and what to practice next.',
    fields: {
      desire: 'I want one room for my music: the songs I am writing, my recordings and what to practice next, so I stop starting over every evening.',
      realm: 'About 40 voice memos on my phone (useful), lyrics in a paper notebook (scattered), and a practice list I made once and never opened again.',
      powers: '1. Show me the one song I am working on now\n2. Keep the lyrics and recordings of a song together\n3. Tell me what to practice for the next 20 minutes',
      rhythm: 'After dinner, about 30 minutes, with my phone on the music stand. My hands are on the guitar, so big buttons.',
      bonds: 'A new voice memo lands in the song I picked. When I finish a song, the practice plan moves on to the next one.',
      laws: 'My recordings stay on my phone. No monthly cost. Code I can read, with a note for every change.',
      proof: 'For two weeks I pick up the guitar and know what to play within one minute.',
    },
  },
  {
    id: 'home-base',
    name: 'Home Base',
    pitch: 'A memory for the house: what broke, who fixed it, what is due.',
    fields: {
      desire: 'I want one place that remembers my house for me: what broke, who fixed it and what is due next, so I stop searching through old messages.',
      realm: 'A folder of receipts (a mess), photos of the fuse box and the water heater (useful), and repair numbers in my contacts.',
      powers: '1. Show me what is due this month\n2. Find the last repair of an appliance in two taps\n3. Keep the photo, the date and the cost of a repair together',
      rhythm: 'Once a month on a Sunday, on my laptop, ten minutes. On my phone only when something breaks.',
      bonds: 'A repair I log sets the next due date. A photo of a receipt goes to the appliance it belongs to.',
      laws: 'Receipts and addresses stay with me. No accounts and no monthly cost. Plain words.',
      proof: 'The water heater breaks, and its model, its age and the last repair are in front of me in under a minute.',
    },
  },
]);
