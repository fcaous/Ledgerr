# Ledger setup (about 15 minutes, all from your phone)

Ledger is a web app that installs like an app. It works offline. Your data lives on the phone, and Supabase (optional) backs it up and syncs devices.

## 1. Supabase (optional, for backup and sync)
1. supabase.com > New project (free plan is fine).
2. SQL Editor > New query > paste everything from `supabase.sql` > Run.
3. Project Settings > API: copy the **Project URL** and the **anon / publishable key**. You'll paste both into the app (Settings > Sync).
4. Authentication > Providers > Email: turn "Confirm email" off if you don't want a confirmation mail.

## 2. Put the app online (needed once, so it can be installed)
Supabase can't host web pages, so use any free static host. Easiest from a phone is GitHub Pages:
1. github.com > New repository (public) named `ledger`.
2. Add file > Upload files > upload everything in this folder (all files, no folders needed) > Commit.
3. Settings > Pages > Branch `main` / root > Save. After a minute you get `https://YOURNAME.github.io/ledger/`.

(Cloudflare Pages or Netlify work too: upload the folder, you get a URL.)

## 3. Use it right away
Open the URL in Chrome > menu > **Install app** / **Add to Home screen**. It now opens full screen and works offline.

## 4. Get a real APK (optional)
1. Go to pwabuilder.com, paste your URL, tap Start.
2. Package for stores > Android > keep defaults > Generate.
3. Download the zip, extract it, and install the `.apk` (allow "install unknown apps" for your file manager).
Keep the signing key file from that zip. You need it to publish updates to the same app.

## Updating
Re-upload changed files to GitHub. The app updates itself next time it's opened online.

## Good to know
- Phone-only use needs no Supabase at all. Settings > Backup saves a file you can restore later.
- Two devices editing the same record: the newest edit wins.
- Reminders show when you open the app. Pushing alerts while the app is closed needs a server, which this setup avoids.
- The PIN lock hides the app. It doesn't encrypt the data stored on the phone.

## Crypto watch (Money > Crypto)
Add a public address (no seed phrase, no private key) and Ledger shows the balance and its value in your main currency. Supported: Bitcoin, Ethereum, BNB Chain, Litecoin, Solana, Tron, plus USDT/USDC on Ethereum, BNB Chain and Tron. Balances come from free public servers and update when you open the page. Wallet addresses sync to your Supabase like your other data.

## Sound and motion
Settings > General has a sound on/off switch and a volume slider. Animations respect your phone's "reduce motion" setting.

## New: files, budgets, fingerprint

- **Sources needs one more SQL run.** Open Supabase, SQL Editor, New query, paste the whole updated `supabase.sql`, Run. It is safe to run again. Without it, files stay on the phone only.
- Free plan limits: 1 GB total, 50 MB per file. Bigger files stay on the device.
- **Share links** need you signed in under Settings. They stop working when they expire or when you delete the file.
- **Fingerprint** needs a PIN first (your backup), a phone with a fingerprint or screen lock, and the installed app or an https address.
- **Backup zip** (Settings) holds your data and every file. Restore accepts the same zip.
