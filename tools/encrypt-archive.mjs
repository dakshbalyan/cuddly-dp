import { readFile, writeFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";

const [, , inputPath, outputPath, passphrase] = process.argv;

if (!inputPath || !outputPath || !passphrase) {
  console.error("Usage: node tools/encrypt-archive.mjs <input.json> <output.json.enc> <passphrase>");
  process.exit(1);
}

const encoder = new TextEncoder();
const iterations = 310000;
const salt = webcrypto.getRandomValues(new Uint8Array(16));
const iv = webcrypto.getRandomValues(new Uint8Array(12));

function toBase64(bytes) {
  return Buffer.from(bytes).toString("base64");
}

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
    salt,
    iterations,
    hash: "SHA-256",
  },
  keyMaterial,
  { name: "AES-GCM", length: 256 },
  false,
  ["encrypt"],
);

const plaintext = await readFile(inputPath);
const ciphertext = await webcrypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);

const archive = {
  version: 1,
  algorithm: "AES-GCM",
  kdf: {
    name: "PBKDF2",
    hash: "SHA-256",
    iterations,
    salt: toBase64(salt),
  },
  iv: toBase64(iv),
  ciphertext: toBase64(new Uint8Array(ciphertext)),
};

await writeFile(outputPath, `${JSON.stringify(archive, null, 2)}\n`);
console.log(`Encrypted archive written to ${outputPath}`);

