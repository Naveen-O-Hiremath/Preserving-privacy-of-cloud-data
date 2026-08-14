# DriveGuard

A privacy checkup for a real folder in your Google Drive. You connect your Google
account, pick a folder with Google's own folder picker, and DriveGuard scans it (and
its subfolders) for files whose **names** or **sharing settings** suggest they might
need extra protection — passports, salary slips, medical records, files shared
"Anyone with the link," and so on.

DriveGuard reads only file names, MIME types, and sharing permissions via Google's
read-only `drive.metadata.readonly` scope. It never requests, opens, or downloads
file contents.

This is a personal, local, single-user tool — it runs on `localhost` and isn't meant
to be deployed as a multi-user public service as-is.

## 1. Set up a Google Cloud project (one-time)

1. Go to https://console.cloud.google.com/ and create a new project (e.g. "DriveGuard Local").
2. **APIs & Services → Library**: search **Google Drive API** → Enable. Then search
   **Google Picker API** → Enable. Both must be enabled separately.
3. **APIs & Services → Google Auth Platform** (this is the current name for the OAuth
   consent screen setup, split into Branding / Audience / Data Access / Clients tabs):
   - **Branding**: App name `DriveGuard`, user support email = your email.
   - **Audience**: choose **External**, and leave publishing status as **Testing**.
     You do not need to submit for verification — this app only ever has one test
     user (you).
   - **Data Access → Add or remove scopes**: add
     `https://www.googleapis.com/auth/drive.metadata.readonly` and
     `https://www.googleapis.com/auth/userinfo.email`. Save.
   - **Audience → Test users**: add your own Google account email. Required, or
     sign-in will be rejected.
4. **Clients tab → Create Client**:
   - Application type: **Web application**.
   - Name: `DriveGuard Web Client`.
   - Authorized redirect URIs: add exactly `http://localhost:3000/auth/google/callback`.
   - Save, then copy the **Client ID** and **Client secret**.
5. **APIs & Services → Credentials → Create credentials → API key.** Copy the key.
   Then click into it and restrict it:
   - Application restrictions → **Websites** → add `http://localhost:3000/*`.
   - API restrictions → **Restrict key** → select only **Google Picker API**.
6. (Optional, recommended) **IAM & Admin → Settings** → copy your **Project number**.

## 2. Configure the app

```
cp .env.example .env
```

Fill in `.env`:

| Variable | Where it comes from |
|---|---|
| `GOOGLE_CLIENT_ID` | Step 4 |
| `GOOGLE_CLIENT_SECRET` | Step 4 |
| `GOOGLE_API_KEY` | Step 5 |
| `GOOGLE_APP_ID` | Step 6 (optional but recommended) |
| `SESSION_SECRET` | Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `REDIRECT_URI` | Leave as `http://localhost:3000/auth/google/callback` unless you change `PORT` |
| `PORT` | Leave as `3000` unless it's taken |

## 3. Run it

```
npm install
npm start
```

Open http://localhost:3000.

## 4. Using it

1. Click **Connect Google Drive** and sign in. Google will show an
   **"unverified app"** warning — click **Advanced → Go to DriveGuard (unsafe)**.
   This is expected: the app is unverified because it's just for you, not because
   anything is wrong.
2. Click **Choose folder** and pick a folder from the picker (click it once to
   select, then hit **Select** — you don't need to open it).
3. DriveGuard scans that folder and its subfolders (up to 1,000 files / 6 levels
   deep) and shows a risk breakdown per file, plus a summary.
4. Click **Rescan** anytime to refresh, or **Sign out** to disconnect (this also
   revokes DriveGuard's access on Google's side).

### A note on reconnecting

Because this app stays in Google's "Testing" publishing status (the correct choice
for a personal tool — publishing to production requires a Google security review),
**Google expires the connection after about 7 days**. If a scan suddenly fails,
you'll see a "Please reconnect" banner — just click it and sign in again.

## Encrypt & Decrypt tab

A standalone file-encryption tool, independent of Google Drive — nothing in this
tab ever touches the network. Everything runs in your browser via the Web Crypto
API (AES-256-GCM, with PBKDF2/600,000 iterations if you use a passphrase).

- **Encrypt**: pick a file, choose **Passphrase** (you supply and remember it) or
  **Random key** (DriveGuard generates one and shows it to you *once* — copy it
  somewhere safe, it's never stored). Downloads a `.driveguard` file.
- **Decrypt**: pick the `.driveguard` file and supply the same passphrase/key.
- Encrypt it here, then upload the `.driveguard` file to Drive yourself if you want
  it stored there — DriveGuard never uploads anything on your behalf.

## History tab

A log of your scans and encrypt/decrypt actions (filenames, timestamps, risk
summary) — never the actual passphrases or keys, which DriveGuard never sees in
the first place. Stored locally in `data/history.json`; "Clear history" wipes it.

## Project structure

```
server/            Express backend — OAuth, Drive scanning, risk scoring, history
  index.js         App bootstrap, session + device-id middleware
  googleClient.js  OAuth2 client helpers, session token handling
  driveScan.js     Recursive (BFS) Drive folder walk
  riskEngine.js    Content x exposure risk scoring, keyword rules, mimeType mapping
  historyStore.js  JSON-file-backed activity history, capped per device
  routes/          auth.js, picker.js, scan.js, history.js
public/            Static frontend served by Express
  index.html, styles.css, app.js   Scan / History UI, toasts, tabs
  crypto.js                        Client-side Web Crypto encrypt/decrypt
```
