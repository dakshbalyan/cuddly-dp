const archiveInput = document.querySelector("#archive-input");
const passphraseInput = document.querySelector("#passphrase-input");
const unlockButton = document.querySelector("#unlock-button");
const unlockStatus = document.querySelector("#unlock-status");
const unlockView = document.querySelector("#unlock-view");
const chatView = document.querySelector("#chat-view");
const messageList = document.querySelector("#message-list");
const contactName = document.querySelector("#contact-name");
const chatMeta = document.querySelector("#chat-meta");
const searchToggle = document.querySelector("#search-toggle");
const searchBar = document.querySelector("#search-bar");
const searchInput = document.querySelector("#search-input");
const searchCount = document.querySelector("#search-count");
const lockButton = document.querySelector("#lock-button");

const CONTACT_DISPLAY_NAME = "Daksh 🫄🏻";

let decryptedArchive = null;
let visibleMessages = [];

const decoder = new TextDecoder();
const encoder = new TextEncoder();

function formatContactName(name) {
  if (!name) {
    return "Our chat";
  }
  if (name === "Daksh Balyan" || name.startsWith("Daksh Balyan")) {
    return CONTACT_DISPLAY_NAME;
  }
  return name;
}

function bytesToBase64(bytes) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function base64ToBytes(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function deriveKey(passphrase, salt, iterations) {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
}

async function decryptArchive(archive, passphrase) {
  if (archive.version !== 1 || archive.algorithm !== "AES-GCM") {
    throw new Error("Unsupported archive format.");
  }

  const salt = base64ToBytes(archive.kdf.salt);
  const iv = base64ToBytes(archive.iv);
  const ciphertext = base64ToBytes(archive.ciphertext);
  const key = await deriveKey(passphrase, salt, archive.kdf.iterations);
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);

  return JSON.parse(decoder.decode(plaintext));
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[char]);
}

function highlight(text, query) {
  const safe = escapeHtml(text);
  if (!query) {
    return safe;
  }
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return safe.replace(new RegExp(`(${escapedQuery})`, "ig"), "<mark>$1</mark>");
}

function dateKey(message) {
  return message.dateLabel || message.timestampText?.split(",")[0] || "";
}

function renderMessages(messages, query = "") {
  const fragment = document.createDocumentFragment();
  let lastDate = "";

  messages.forEach((message) => {
    const currentDate = dateKey(message);
    if (currentDate && currentDate !== lastDate) {
      const date = document.createElement("div");
      date.className = "date-pill";
      date.textContent = currentDate;
      fragment.append(date);
      lastDate = currentDate;
    }

    const row = document.createElement("div");
    row.className = `message-row ${message.sender}`;

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.innerHTML = `${highlight(message.text, query)} <span class="timestamp">${escapeHtml(message.timeLabel || "")}</span>`;

    row.append(bubble);
    fragment.append(row);
  });

  messageList.replaceChildren(fragment);
  messageList.scrollTop = messageList.scrollHeight;
}

function applySearch() {
  const query = searchInput.value.trim();
  if (!decryptedArchive) {
    return;
  }

  visibleMessages = query
    ? decryptedArchive.messages.filter((message) => message.text.toLowerCase().includes(query.toLowerCase()))
    : decryptedArchive.messages;

  searchCount.textContent = query ? `${visibleMessages.length}` : "";
  renderMessages(visibleMessages, query);
}

function showChat() {
  if (!decryptedArchive) {
    return;
  }

  unlockView.hidden = true;
  chatView.hidden = false;
  renderMessages(visibleMessages);
}

async function unlock() {
  unlockStatus.textContent = "";

  const file = archiveInput.files?.[0];
  const passphrase = passphraseInput.value;
  if (!file || !passphrase) {
    unlockStatus.textContent = "Choose the archive and enter the passphrase.";
    return;
  }

  unlockButton.disabled = true;
  unlockButton.textContent = "Decrypting...";

  try {
    const archive = JSON.parse(await file.text());
    decryptedArchive = await decryptArchive(archive, passphrase);
    visibleMessages = decryptedArchive.messages;

    contactName.textContent = formatContactName(decryptedArchive.contactName);
    chatMeta.textContent = `${visibleMessages.length.toLocaleString()} messages, decrypted on this device`;
    passphraseInput.value = "";
    showChat();
  } catch (error) {
    unlockStatus.textContent = "Could not unlock. Check the file and passphrase.";
  } finally {
    unlockButton.disabled = false;
    unlockButton.textContent = "Unlock chat";
  }
}

function lock() {
  decryptedArchive = null;
  visibleMessages = [];
  messageList.replaceChildren();
  searchInput.value = "";
  searchCount.textContent = "";
  searchBar.hidden = true;
  chatView.hidden = true;
  unlockView.hidden = false;
}

unlockButton.addEventListener("click", unlock);
passphraseInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    unlock();
  }
});

searchToggle.addEventListener("click", () => {
  searchBar.hidden = !searchBar.hidden;
  if (!searchBar.hidden) {
    searchInput.focus();
  }
});

searchInput.addEventListener("input", applySearch);
lockButton.addEventListener("click", lock);

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

window.__archiveHelpers = { bytesToBase64 };
