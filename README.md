# M Train

Short math games for AMC 8 practice. The first game is **25-0**, a mental-math season.
It is a static site: plain HTML, CSS and JavaScript modules with no build step.

## Run it locally

```bash
cd source
python3 -m http.server 8643
```

Then open http://localhost:8643. Pages must be served over http; opening the files directly won't load the modules.

## Tests

```bash
cd source
npm test
```

The generator tests check every topic and level against an independent brute-force answer.
Set `SEEDS=2000 npm test` for a longer run.

## Deploy (GitHub Pages)

Push the `source` folder to a GitHub repo, then go to Settings → Pages and serve from the branch root.
The `.nojekyll` file is already there.

## Progress and backups

- Progress lives in the browser (`localStorage`, keys `mtrain.v1.*`).
- **Send Progress** (the share button in the title bar) produces a text report with a backup code.
  Paste that code into Parent panel → Restore on any device to bring progress back.
- **Auto-backup to Google Sheets** is optional. It is off until you set it up:
  1. Create a Google Sheet. Open Extensions → Apps Script and paste in `tools/apps-script.gs`.
  2. Change `TOKEN` to a random string.
  3. Deploy → New deployment → Web app. Set Execute as: Me and Who has access: Anyone. Copy the `/exec` URL.
  4. In `shared/config.js`, set `BACKUP.URL` to that URL and `BACKUP.TOKEN` to the same string.

  After every run, a row is added to the sheet's "M Train" tab.

  Optional daily email: in Apps Script, open Triggers (the clock icon) → Add trigger.
  Choose function `dailyDigest`, event source **Time-driven**, type **Day timer**, and pick an hour.
  It emails the Sheet owner a summary of the last 24 hours: runs, levels, weakest topics, misses and the latest backup code.
  Nothing is sent on days he doesn't play.

  Notes:
  - The browser can't read Apps Script's reply, so "sent" in the app only means the request left the phone. If no rows appear, check the token and that access is set to "Anyone".
  - If you edit the script later, go to Deploy → Manage deployments → edit → **New version**. That keeps the same URL.
  - Anyone can see the URL and token in the public page source. The data has no name or school, and the token only filters out random junk.

## Parent panel

Long-press the **CAN YOU GO 25-0?** title on the 25-0 home screen. The first time, you choose a 4-digit code.
From the panel you can:
- turn topics on or off
- set a topic's level
- name the device
- restore, export or import progress
- send a backup immediately

## Updates on a phone home-screen app

`sw.js` is a network-first service worker. On every load it asks the server whether each file has changed, so a new deploy shows up the next time the app opens.
If the app was only in the background, it may resume the old page. Swipe it closed and reopen it to load the new version.
When there is no connection, it falls back to the last saved copy.
