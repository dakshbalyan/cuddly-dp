# WhatsApp Memory WebApp

Mobile-first static prototype for viewing an encrypted WhatsApp export locally in the browser.

## V0 Shape

- Static hosted app shell.
- Encrypted archive delivered separately by email.
- Passphrase shared separately over a call.
- Decryption happens in the browser with Web Crypto.
- Decrypted messages stay in memory only.
- Search runs against the in-memory decrypted messages.
- Media attachments are deferred.
- Timestamps display exactly as exported.

## Local Prototype

Serve the app:

```powershell
# If you haven't already, install http-server:
# npm install http-server --save-dev

# Then, run the server:
npm start
```

Open:

```text
http://127.0.0.1:4174/
```

Generate a sample encrypted archive:

```powershell
node tools/encrypt-archive.mjs data/sample-chat.json data/private/sample-chat.json.enc "anniversary test phrase"
```

Then choose `data/private/sample-chat.json.enc` in the app and unlock with:

```text
anniversary test phrase
```

## Android Export Parser

Parse a WhatsApp Android `.txt` export:

```powershell
node tools/parse-whatsapp-android.mjs data/raw/export.txt data/private/parsed-chat.json "Daksh 🫄🏻" "Pratishtha 🍓"
```

Encrypt the parsed output:

```powershell
node tools/encrypt-archive.mjs data/private/parsed-chat.json data/private/chat.json.enc "long private passphrase"
```

Verify an encrypted archive without printing messages:

```powershell
node tools/decrypt-archive.mjs data/private/chat.json.enc "long private passphrase"
```

## Privacy Rules

- Do not commit raw WhatsApp exports.
- Do not commit decrypted parsed JSON.
- Do not store plaintext messages in browser storage.
- Do not add analytics, remote fonts, third-party scripts, or external assets.
- Deliver the archive and passphrase through separate channels.

