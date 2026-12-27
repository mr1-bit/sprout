# Sprout

A language-learning PWA: a lesson path with XP, streaks and hearts, driven by active recall and spaced repetition. No build step, no server code, no dependencies.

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

## Change the content
Edit `data.js`, or import a text/CSV deck in the Decks tab (.apkg files are not supported).
After editing files, bump `VERSION` in `sw.js`.

## Limits
Progress is stored in the browser on one device (export a backup in Settings). No accounts or reminders.
Audio uses the device's built-in voices, so quality and availability vary.
