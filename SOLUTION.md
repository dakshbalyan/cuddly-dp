# WhatsApp Memory WebApp Solution Notes

## Context

This project is a 6th anniversary gift: a mobile web app that lets my partner browse our recovered WhatsApp export as if she were reading the original chat on WhatsApp.

Primary user:
- My partner, on an iPhone 13 in Sydney.

Data source:
- A WhatsApp `.txt` export of chats with one specific contact.

Primary goal:
- Preserve and present the chat history privately, beautifully, and offline.

Relationship context:
- Long-distance: Sydney and Bangalore.
- The app should feel personal, intimate, and trustworthy rather than like a generic archive viewer.

## P0 Non-Negotiables

### 1. Security And Privacy

The chat data is personal and must not be exposed to anyone except the intended recipient.

Requirements:
- No chat data should be sent to a server after delivery.
- The app should work without a backend for v0.
- The chat archive should be encrypted before delivery.
- The decrypted chat data should only exist locally on her device during use.
- The app should defend against accidental leakage through logs, analytics, remote APIs, third-party scripts, and network calls.
- The app should be served over HTTPS if hosted at all, to prevent tampering and man-in-the-middle attacks.
- No analytics, trackers, CDNs, fonts, crash reporting, or third-party embeds in v0.

Important security principle:
- A browser app cannot perfectly protect secrets from a compromised device or malicious browser extension, but it can avoid unnecessary exposure and keep the threat model small.

### 2. Accessibility And Offline Use

She should be able to access the chats on her phone, including offline.

Requirements:
- Optimized primarily for iPhone 13 viewport and Safari.
- The app should be installable or saveable to the home screen as a PWA.
- After first setup, it should work offline.
- Search must work locally.
- Chat browsing should remain fast for a large static archive.
- Delivery should be simple enough that she can set it up without technical effort.

Potential delivery ideas:
- Send a link to a static app plus an encrypted archive file and passphrase.
- Send a single self-contained HTML file that contains the encrypted data and decrypts locally.
- Send a small zipped folder containing `index.html`, app assets, and encrypted chat data.
- Host the static shell online, but keep the encrypted data separately delivered.

### 3. Authenticity

The experience should feel like WhatsApp, not like reading a text file.

Requirements:
- Mobile-first WhatsApp-like UI.
- Chat bubbles aligned by sender.
- Date separators.
- Message timestamps.
- Search similar to WhatsApp search.
- Smooth scrolling through history.
- Support for emoji and multiline messages.
- Optional future support for media placeholders, exported images, voice notes, and attachments.

Design direction:
- Familiar WhatsApp colors and spacing.
- iPhone 13 safe-area support.
- A top chat header with contact name/photo.
- Background pattern similar in spirit to WhatsApp, without copying protected assets directly.
- Day separators like "Today", "Yesterday", or exact dates depending on archive age.
- Long chat history should feel scrollable and alive, not like a database table.

## Recommended V0 Architecture

### Local-First Static Web App

Build a static web app with no backend.

Core components:
- `index.html`
- CSS optimized for iPhone 13.
- JavaScript parser/renderer/search.
- Encrypted chat payload, likely as a separate `.json.enc` file.
- Optional service worker for offline caching.

Flow:
1. Parse WhatsApp export locally during build time.
2. Convert messages into structured JSON.
3. Encrypt the JSON with a strong passphrase-derived key.
4. Deliver the static app and encrypted data.
5. On first open, she enters the passphrase.
6. Browser decrypts the archive locally using Web Crypto.
7. App stores encrypted data and optionally a derived unlock token locally.
8. App renders the WhatsApp-like chat UI and search.

Why this is the best v0 direction:
- No server needs to store or process private messages.
- Offline support is straightforward.
- The encrypted data can be delivered separately from the app.
- The app is easy to test on iPhone Safari.
- It keeps the scope realistic while respecting the P0 constraints.

## Encryption Approach

Use browser-native Web Crypto APIs.

Suggested scheme:
- AES-GCM for authenticated encryption.
- PBKDF2 or Argon2id for passphrase-based key derivation.
- Random salt per archive.
- Random IV per encrypted payload.
- Store metadata with the encrypted file:
  - encryption version
  - KDF algorithm
  - salt
  - IV
  - ciphertext

Preferred if practical:
- Argon2id via a carefully bundled local WASM implementation.

Simpler v0:
- PBKDF2 with a high iteration count using Web Crypto.

Tradeoff:
- PBKDF2 is easier because it is browser-native.
- Argon2id is stronger against GPU cracking but adds dependency and bundling complexity.

Passphrase delivery:
- Do not email the encrypted archive and passphrase together.
- Better: send encrypted data via email or link, then share the passphrase through a separate channel such as a phone/video call, handwritten note, or in-person message.
- Use a long memorable phrase, not a short password.

Example passphrase style:
- A private sentence only the two of us understand.

## Hosting And Delivery Options

### Option A: Single Self-Contained HTML File

Description:
- One `index.html` contains the UI, app logic, and encrypted data.

Pros:
- Simplest to send.
- No server needed.
- Opens locally in browser.
- Good privacy story.

Cons:
- iOS Safari may have quirks with local files.
- PWA/offline install support may be weaker from a local file.
- Large chat archives can make the file heavy.

### Option B: Static Hosted App Plus Encrypted File

Description:
- Host the app shell on a static host.
- Send encrypted chat data separately or let her import it.

Pros:
- Easier PWA installation.
- HTTPS protects app delivery.
- App can be updated without resending archive.
- Encrypted data remains useless without passphrase.

Cons:
- The encrypted file may still be fetched over the network.
- Need to ensure no logs or analytics capture private filenames or metadata.
- Hosting introduces trust and availability concerns.

Recommended static hosts:
- GitHub Pages with a private repo is awkward because Pages is public.
- Netlify/Vercel are convenient but add third-party hosting.
- Cloudflare Pages is also convenient but still third-party.
- A self-hosted HTTPS server is possible but probably too much for v0.

Privacy note:
- Hosting the app shell is acceptable if the shell contains no plaintext chat data and uses no third-party scripts. The encrypted archive can still be delivered independently.

### Option C: Zipped Local App Folder

Description:
- Send a zip containing app files and encrypted data.
- She unzips and opens `index.html`.

Pros:
- No hosting.
- Data stays local.
- Cleaner than one massive HTML file.

Cons:
- More setup friction on iPhone.
- iOS file handling may be annoying.
- Service worker/PWA support from local files is limited.

## Recommended V0 Decision

Start with:
- Static hosted app shell over HTTPS.
- No backend.
- No analytics or third-party runtime assets.
- Encrypted chat archive imported locally by the user or bundled only in encrypted form.
- Passphrase delivered separately.
- PWA support for offline access after first load.

Fallback for maximum privacy:
- Build a single self-contained HTML file as an export artifact.

This gives two deliverables:
- `web/`: polished hosted/PWA version.
- `dist/love-archive.html`: portable local-only version.

## Data Processing Plan

WhatsApp exports vary by locale and platform, so parsing should be tested against the actual file.

Common Android export format:
```text
12/31/23, 10:45 PM - Name: Message text
12/31/23, 10:46 PM - Name: Another message
```

Common iOS export format:
```text
[12/31/23, 10:45:12 PM] Name: Message text
```

Parser responsibilities:
- Detect message boundaries.
- Extract timestamp.
- Extract sender.
- Preserve multiline messages.
- Preserve emoji.
- Handle system messages.
- Normalize sender identity into `me`, `partner`, or `system`.
- Store original text where useful for audit/debugging.

Structured message shape:
```json
{
  "id": "msg_000001",
  "timestamp": "2020-01-01T10:45:00+05:30",
  "sender": "me",
  "senderName": "Daksh",
  "text": "Message text",
  "type": "text"
}
```

Potential issue:
- The export may mix Sydney and Bangalore context, but timestamps are usually stored as exported from the device timezone. We should decide whether to display original timestamps exactly or normalize them.

Recommended v0:
- Display timestamps exactly as they appeared in the export where possible.
- Store parsed ISO timestamps separately for sorting and search.

## Search Plan

V0 search:
- Local in-memory search over decrypted messages.
- Search by message text.
- Case-insensitive.
- Highlight matching terms.
- Jump to selected result in chat.

Later:
- Date filtering.
- Sender filtering.
- Search result counts by year/month.
- Fuzzy search.
- "On this day" memories.

## WhatsApp-Like UI Plan

Primary screen:
- Chat header with contact name/photo.
- Scrollable message list.
- Date separators.
- Incoming/outgoing bubbles.
- Timestamp inside or under each bubble.
- Search icon in header.
- Jump-to-bottom button.

iPhone 13 target:
- Width: 390 CSS px in portrait.
- Height: 844 CSS px in portrait.
- Account for notch/safe areas:
  - `env(safe-area-inset-top)`
  - `env(safe-area-inset-bottom)`

Performance:
- Use virtualized rendering if the export is large.
- Avoid rendering tens of thousands of DOM nodes at once.
- Keep search index local and lightweight.

## Offline Plan

Use a service worker for:
- App shell caching.
- CSS/JS caching.
- Optional encrypted archive caching.

Storage options:
- Cache API for app shell.
- IndexedDB for encrypted archive and user preferences.
- Avoid storing plaintext messages persistently unless explicitly accepted.

Recommended v0 privacy default:
- Store encrypted archive persistently.
- Require passphrase after browser/app restart.
- Optionally add "Remember on this device" later, with clear tradeoffs.

## Threat Model

Protect against:
- Accidental server-side exposure.
- Network interception of hosted app shell.
- Leaked plaintext chat files.
- Third-party tracking.
- Casual access by someone who receives only the encrypted file.
- Tampering with app delivery if HTTPS and integrity controls are used.

Not fully protected against:
- A compromised phone.
- Malware or malicious browser extensions.
- Someone who has both the encrypted archive and passphrase.
- Weak passphrases.
- Screenshots or shoulder surfing.
- Browser bugs.

Mitigations:
- Strong passphrase.
- Separate delivery channels.
- No backend.
- No plaintext logs.
- Content Security Policy.
- Subresource Integrity if external resources are ever used.
- Prefer no external resources at all.

## Content Security Policy

For hosted v0, use a strict CSP:

```http
default-src 'self';
script-src 'self';
style-src 'self';
img-src 'self' data:;
font-src 'self';
connect-src 'self';
media-src 'self' blob:;
object-src 'none';
base-uri 'none';
form-action 'none';
frame-ancestors 'none';
```

If the encrypted archive is imported locally instead of fetched, `connect-src` can remain very strict.

## Emotional Product Ideas

Small touches that fit the anniversary gift:
- First unlock screen with a short personal note.
- Timeline markers for anniversaries.
- "On this day" mode.
- Favorite messages.
- Year/month jump.
- A gentle empty/loading state while decrypting.
- A private cover screen before unlock.
- Optional "Sydney / Bangalore" visual detail in the unlock screen.

Important:
- Keep the core chat experience authentic. The romantic layer should not get in the way of reading.

## Implementation Milestones

### Milestone 1: Parser Prototype

Deliverables:
- Parse the real WhatsApp `.txt`.
- Produce normalized JSON.
- Generate parsing report:
  - message count
  - first date
  - last date
  - senders detected
  - unparsed lines count

### Milestone 2: Static UI Prototype

Deliverables:
- Render sample parsed messages.
- iPhone 13 layout.
- WhatsApp-like bubbles, dates, and header.
- Basic local search.

### Milestone 3: Encryption Prototype

Deliverables:
- Encrypt JSON into archive format.
- Decrypt in browser using passphrase.
- No plaintext archive committed to repo.

### Milestone 4: Offline PWA

Deliverables:
- Manifest.
- Service worker.
- Offline app shell.
- Encrypted archive import/cache.

### Milestone 5: Polish And iPhone Testing

Deliverables:
- Test on actual iPhone Safari.
- Test home-screen install.
- Test airplane mode.
- Test large archive scrolling.
- Test wrong passphrase UX.
- Test search performance.

## Open Decisions

- Should the encrypted archive be bundled with the app or imported by her?
- Should the app remember the passphrase on her device?
- Should plaintext decrypted messages ever be stored in IndexedDB?
- Should media attachments be included in v0 or deferred?
- Should timestamps be displayed exactly as exported or normalized?
- What is the safest and least-friction delivery path for her iPhone?
- Should the app be hosted temporarily and then taken offline after setup?

## Current Recommended Answers

- Bundle only encrypted data, never plaintext.
- Do not remember the passphrase in v0.
- Do not persist plaintext messages in v0.
- Defer media attachments unless the export includes important photos/media that are essential to the gift.
- Display timestamps as close to WhatsApp/export format as possible.
- Use a hosted HTTPS static shell for setup plus offline PWA caching.
- Also generate a self-contained local HTML backup.

## Repo Hygiene

Rules for this project:
- Never commit the raw WhatsApp export.
- Never commit decrypted JSON.
- Add raw exports, decrypted outputs, and local secrets to `.gitignore`.
- Use placeholder/sample chat data for development.
- Keep generated encrypted archive files clearly named.

Suggested ignored paths:
```gitignore
data/raw/
data/decrypted/
data/private/
*.txt
*.json
*.json.enc
*.key
*.secret
```

Need to be careful:
- Ignoring all `*.json` may conflict with app config files such as `package.json`. A better project-specific `.gitignore` should be written once the app structure is known.

## Immediate Next Step

Create a tiny parser proof of concept against a redacted sample export. Once the real export format is confirmed, build the static UI around the structured message model.

## V0 Decisions From Follow-Up

Decisions:
- Use a static hosted app shell as the primary delivery path.
- Send the encrypted archive separately over email.
- Share the passphrase only over a call.
- Keep local-file opening as a fallback if hosting/PWA setup has issues.
- Keep the encrypted archive separate from the app so the project can later grow into a secure backend.
- Use the Android WhatsApp export format as the initial parser target.
- Display timestamps exactly as exported from my device.
- Data size is small, around 900 KB, so v0 does not need heavy indexing or virtualization immediately.
- Defer media attachments for v0.
- Never persist decrypted messages.
- Search can run against decrypted in-memory messages only after unlock.

## Answers To Current Architecture Questions

### Is encryption needed if everything is local?

Yes, because the data is not only local. It has to be delivered, imported, cached, backed up, and possibly stored on a phone or email account.

Encryption protects:
- The emailed archive.
- Accidental forwarding.
- Cloud email/provider storage.
- iCloud/device backups that include downloaded files.
- A static host if the encrypted archive is ever fetched from it.
- Anyone who gets the archive but not the passphrase.

If the data were generated directly on her phone and never moved, encryption would matter less. In this project, encryption is still one of the core controls.

### Optimal iOS Delivery

Best primary path:
- Host the static app shell over HTTPS.
- Make it PWA-capable with a web app manifest and service worker.
- Ask her to open the link in Safari and use Share > Add to Home Screen.
- Email the encrypted archive separately.
- She imports the archive into the app and enters the passphrase from the call.

Reasoning:
- Installable PWAs require HTTPS, localhost, or loopback. A `file://` page is not the best iOS installation/offline path.
- iOS install flow is user-driven through the Share menu.
- Service workers provide offline caching for the app shell.
- Keeping the archive separate preserves privacy and future flexibility.

Fallback:
- Send a zip or single HTML artifact only if the hosted path fails.

### Security While Online

When the device is online and the app is running:
- The encrypted archive is read from a local file input.
- Decryption happens inside the browser.
- The passphrase is used to derive a key locally.
- Plaintext messages are held in JavaScript memory only.
- Search scans the in-memory message array.
- No plaintext is written to IndexedDB, Cache API, LocalStorage, logs, URLs, or network requests.
- The app should use a strict Content Security Policy.
- The app should have no third-party scripts, analytics, fonts, embeds, or remote images.

Remaining risks:
- A compromised phone can read the screen or browser memory.
- A malicious browser/OS extension or WebKit bug is outside our control.
- If the hosted JavaScript is maliciously changed, it could exfiltrate data after unlock.

Mitigations:
- HTTPS.
- Locked-down hosting account.
- No third-party runtime dependencies.
- Optional future Subresource Integrity or signed release checks.
- Keep a local fallback copy of the known-good app.
- Consider pinning a version hash in the email instructions before unlock.

### How Web Crypto Works Here

Web Crypto exposes `window.crypto.subtle`, a browser-native crypto API available in secure contexts.

V0 flow:
1. Convert passphrase into raw bytes.
2. Import those bytes as PBKDF2 key material.
3. Combine passphrase key material with a random archive salt.
4. Derive a 256-bit AES-GCM key.
5. Decode the archive IV and ciphertext from base64.
6. Call `crypto.subtle.decrypt()`.
7. If the passphrase, salt, IV, or ciphertext is wrong, AES-GCM authentication fails and no plaintext is returned.
8. Parse the decrypted JSON in memory.

Important:
- Web Crypto gives low-level primitives. Correct system design still matters.
- For v0, PBKDF2 is chosen because it is browser-native.
- Argon2id is a possible future improvement, but requires a bundled WASM dependency.

### Domain Procurement

Steps:
1. Pick a domain name.
2. Buy it through an ICANN-accredited registrar or reputable reseller.
3. Enable domain privacy/WHOIS privacy if available.
4. Enable registrar account MFA.
5. Point DNS to the static host.
6. Configure HTTPS on the static host.
7. Keep auto-renew enabled.

Good practical registrars/hosts to evaluate:
- Cloudflare Registrar + Cloudflare Pages.
- Namecheap + Cloudflare Pages/Netlify/Vercel.
- Porkbun + Cloudflare Pages/Netlify/Vercel.

For this project, Cloudflare Pages is a strong fit because it can host a static app with HTTPS and simple DNS, but any static host can work if we keep the app shell dependency-free.

### Can The Passphrase Be Changed With AWS Secrets Manager?

Not for a static frontend-only app in the way people often imagine.

Reason:
- A static web app cannot securely fetch a secret from AWS Secrets Manager without some credential or backend.
- If the browser can retrieve the secret automatically, an attacker who controls the browser session or app code can retrieve it too.
- Secrets Manager is useful for backend-held secrets, not for hiding a client-side decryption passphrase from the client.

Better alternatives:
- Manual passphrase rotation: decrypt locally and re-encrypt the archive with a new passphrase.
- Future backend: authenticated user signs in, backend authorizes access, but still does not need to know the plaintext chat.
- Public-key sharing: encrypt the archive to her device-generated public key, with the private key generated and retained on her device.
- Passwordless unlock later using platform passkeys could protect account access, but not magically hide the archive decryption key from the client at runtime.

V0 answer:
- Keep the passphrase human-shared and separate.
- If rotating, generate a new encrypted archive and email the replacement.

### Secure Search Without Persisting Plaintext

For 900 KB, search does not need a stored plaintext index.

V0 approach:
- Decrypt archive after passphrase entry.
- Keep messages in memory.
- Search with case-insensitive string matching over the in-memory array.
- Clear memory on lock/reload/browser close.
- Do not store plaintext messages or search indexes in IndexedDB, LocalStorage, Cache API, or service worker cache.

This is secure enough for v0 and simpler than maintaining an encrypted search index.

Future options:
- Build an encrypted local search index and decrypt it alongside messages.
- Use a Web Worker for search if UI jank appears.
- Add virtualized rendering if message count becomes large.
