# End-to-End Test Plan (iPhone/Safari)

This guide explains how to test the app on an iPhone to ensure the Web Crypto and PWA features work as expected.

## Important: Secure Context Requirement

The app uses **Web Crypto** (`crypto.subtle`) for decryption. On iPhone Safari, this **only** works in a **secure context**:

- HTTPS URL (e.g., Cloudflare Tunnel, Netlify, Cloudflare Pages)
- `http://localhost` or `127.0.0.1` (only on the device itself)

It will **not** work reliably via:
- `file://` (opening `index.html` from the Files app)
- Plain `http://192.168.x.x` over Wi-Fi

---

## Part A — Prepare on Windows PC

### 1. Verify Local App
```powershell
npm install
npm start
```
Open `http://127.0.0.1:4174/` on your PC to confirm it loads.

### 2. Prepare Encrypted Test Archive
If you don't have one, create a small test archive:
```powershell
node tools/encrypt-archive.mjs data/private/parsed/redacted_parsed.json data/private/test-chat.json.enc "test phrase"
```

### 3. Build iOS Fallback Zip
```powershell
npm run package
```
This creates `whatsapp-memory-app.zip` containing the `web/` folder.

### 4. Transfer to iPhone
Transfer the following separately (AirDrop, iCloud Drive, etc.):
1. `whatsapp-memory-app.zip`
2. `test-chat.json.enc` (or your real encrypted file)

---

## Part B — Setup HTTPS on iPhone (Required for Crypto)

Choose **one** method:

### Option 1: Temporary Tunnel (Fastest)
1. Keep `npm start` running on PC.
2. Run a tunnel (e.g., Cloudflare):
   ```powershell
   cloudflared tunnel --url http://127.0.0.1:4174
   ```
3. Open the printed `https://...` URL in **iPhone Safari**.

### Option 2: Static Hosting
Deploy the `web/` folder to Cloudflare Pages or Netlify and open the HTTPS URL.

---

## Part C — iOS PWA Installation

1. Open the **HTTPS** URL in **Safari**.
2. Tap **Share** (square with arrow).
3. Tap **Add to Home Screen**.
4. Name it and tap **Add**.
5. Open the app from your home screen (it should run without the Safari address bar).

---

## Part D — E2E Test Checklist

| # | Test | Action | Pass Criteria |
|---|------|--------|---------------|
| 1 | Unlock Screen | Open app | Sees title, file picker, passphrase field |
| 2 | Import Archive | Pick `.enc` from Files | File name appears in UI |
| 3 | Wrong Passphrase | Enter `wrong` -> Unlock | Error: "Could not unlock..." |
| 4 | Correct Unlock | Enter correct phrase -> Unlock | Chat view opens with messages |
| 5 | UI Layout | Scroll chat | Bubbles, dates, and timestamps look correct |
| 6 | Search | Search for a known word | Results filter correctly |
| 7 | Lock | Tap **<** (lock) | Returns to unlock screen; data cleared |
| 8 | Offline Shell | Airplane Mode -> Open app | App shell loads from cache |
| 9 | Offline Decrypt| Airplane Mode -> Unlock | Decrypts correctly (local crypto) |

---

## Part E — Troubleshooting

- **"Could not unlock" on local files:** Expected if using `file://` or non-HTTPS. Use a tunnel (Part B).
- **Service Worker not loading:** Ensure you visited the HTTPS site once while online.
- **Debugging:** If you have a Mac, use Safari's Web Inspector to see console errors on the iPhone.
