import { readFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";

const [, , archivePath, passphrase] = process.argv;

if (!archivePath || !passphrase) {
  console.error("Usage: node tools/decrypt-archive.mjs <archive.json.enc> <passphrase>");
  process.exit(1);
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function fromBase64(value) {
  return Uint8Array.from(Buffer.from(value, "base64"));
}

const archive = JSON.parse(await readFile(archivePath, "utf8"));
const keyMaterial = await webcrypto.subtle.importKey(
  "raw",
  encoder.encode(passphrase),
  "PBKDF2",
  false,
  ["deriveKey"],
);

const key = await webcrypto.subtle.deriveKey(
  {
    name: "PBKDF2",
    salt: fromBase64(archive.kdf.salt),
    iterations: archive.kdf.iterations,
    hash: archive.kdf.hash,
  },
  keyMaterial,
  { name: archive.algorithm, length: 256 },
  false,
  ["decrypt"],
);

const plaintext = await webcrypto.subtle.decrypt(
  { name: archive.algorithm, iv: fromBase64(archive.iv) },
  key,
  fromBase64(archive.ciphertext),
);

const parsed = JSON.parse(decoder.decode(plaintext));
console.log(JSON.stringify({
  contactName: parsed.contactName,
  messageCount: parsed.messages?.length || 0,
  firstTimestamp: parsed.messages?.[0]?.timestampText || null,
  lastTimestamp: parsed.messages?.at(-1)?.timestampText || null,
}, null, 2));

