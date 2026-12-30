# Sprout

A Russian-learning PWA (English to Russian): a lesson path with XP, streaks and unlimited hearts, driven by active recall and spaced repetition. No build step, no server code, no dependencies.

## Run it
    python3 -m http.server 8000     # then open http://localhost:8000

## Put it on your phone
Upload this folder to any static HTTPS host (GitHub Pages, Netlify, Cloudflare Pages).
- Android (Chrome): menu > Install app
- iPhone (Safari): Share > Add to Home Screen

## How it works
- New word: see it once, recall its meaning, then produce it yourself.
- Every answer is graded Again / Hard / Good / Easy. SM-2 style scheduling (srs.js) sets the next review.
- Learning steps 1m and 10m, first interval 1 day, Easy 4 days. Day rollover at 04:00.
- Within a session, learning cards come back a few cards later without waiting for the timer.
- Each word has one schedule (Anki would schedule the two directions separately).
- "Practice" on a finished unit never lengthens intervals; a miss still counts.

## Game modes
Choose one in Settings: **Play** (multiple choice, typing single words, building sentences from tiles, matching pairs;
tap or drag), **Type the answer** (default), or **Flashcards**.

Every mode uses active recall: try to remember first, then rate yourself Again, Hard, Good or Easy.
Under **Words to study** you can follow the course, open the whole word list, or study only imported words.

## 500 common words
Pick **500 common words** under **Words to study**: 50 tiles, one lesson of 10 new words each.
The list in `common.js` is our own compilation; its order is an estimate.

## Sets
Give words a set name when importing to make your own course: each list is a tile on the path, unlocked in order.
Choose several files at once for several tiles; long lists are split into tiles of 100 (or 25 or 50).
One file can also describe a whole set:

    {"name": "My Russian", "lists": [{"name": "First 100", "words": [...]}, {"name": "Next 100", "words": [...]}]}

## Add your own words
In the Decks tab, choose a `.json` file or paste JSON. See `words-example.json`. Accepted shapes:

    [{"ru": "собака", "en": "dog", "translit": "sobaka"}]
    [["dog", "собака"]]
    {"dog": "собака"}
    {"name": "Animals", "words": [ ...any list above... ]}

`translit` is optional. Use a list or `/` for several accepted answers. Text/CSV (`dog ; собака`) also works.
The starter course is in `data.js`. After editing files, bump `VERSION` in `sw.js`.

## Typing
An on-screen Cyrillic keyboard is on by default (turn it off in Settings to use your own).
Stress marks are ignored and е is accepted for ё.

## Limits
Progress is stored in the browser on one device (export a backup in Settings). No accounts. Reminders are optional and need a small server: see `reminders/README.md`.
Audio uses the device's built-in voices, so quality and availability vary.
