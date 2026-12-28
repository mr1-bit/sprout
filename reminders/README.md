# Study reminders
A closed web app cannot time its own notifications, so this small Cloudflare Worker does it (free plan is enough for personal use).
The app must be served over HTTPS.

## Set it up in the Cloudflare dashboard (no command line)
Menu names may differ slightly.
1. Create a free account at dash.cloudflare.com.
2. Under **Workers & Pages**, create a Worker (start from "Hello World") and name it `sprout-reminders`. Deploy.
3. **Edit code**, replace everything with the contents of `worker.js`, and deploy.
4. Under **Storage & Databases > KV**, create a namespace (any name).
5. In the Worker's **Bindings**, add that KV namespace with the variable name `SUBS`.
6. In the Worker's **Settings > Triggers**, add a cron trigger: `0 * * * *` (hourly).
7. In the app folder, copy `.env.example` to `.env`, set `PUSH_URL` to the Worker's address (ends in `.workers.dev`),
   then run `node make-config.mjs`. Upload the resulting `push-config.js` with the app. It is not committed to git,
   so if your host builds from the repository, set a `PUSH_URL` variable there and use `node make-config.mjs` as the build command.
8. Open the app, go to Settings and turn on **Study reminders**.

Optional variables: `CONTACT` (`mailto:you@...`, a real address; Apple may reject the placeholder) and
`ALLOW_ORIGIN` (your app's origin, such as `https://name.github.io`).

iPhone and iPad need iOS 16.4 or later, with the app added to the Home Screen.

## Test it
Turn on **Study reminders**, then press **Send test notification** in Settings.
After changing `worker.js`, paste it into **Edit code** again and deploy: the Worker does not update from git.

## Schedule
First reminder after 3 days away, then every 3 to 5 days at random, between 10:00 and 20:00 local time.
They stop after 14 days away and start again once you open the app. Change the numbers at the top of `worker.js`.
