import { readFile, writeFile } from "node:fs/promises";

const [, , inputPath, outputPath, myName, partnerName = "Partner"] = process.argv;

if (!inputPath || !outputPath || !myName) {
  console.error("Usage: node tools/parse-whatsapp-android.mjs <export.txt> <output.json> <myName> [partnerName]");
  process.exit(1);
}

const text = await readFile(inputPath, "utf8");
const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
const messagePattern = /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s(\d{1,2}:\d{2}(?:[\s\u202f]?[AP]M)?)\s-\s([^:]+):\s([\s\S]*)$/i;
const systemPattern = /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s(\d{1,2}:\d{2}(?:[\s\u202f]?[AP]M)?)\s-\s([\s\S]*)$/i;

const messages = [];
let current = null;
let unparsedLines = 0;

function stripEmoji(value) {
  return value.replace(/\p{Extended_Pictographic}/gu, "").trim();
}

function senderFor(name) {
  const normalizedName = name.trim().toLowerCase();
  const normalizedMyName = myName.trim().toLowerCase();
  const myBaseName = stripEmoji(myName).toLowerCase();

  if (
    normalizedName === normalizedMyName
    || normalizedName.includes(normalizedMyName)
    || (myBaseName && normalizedName.includes(myBaseName))
  ) {
    return "partner";
  }
  return "me";
}

function pushCurrent() {
  if (current) {
    messages.push(current);
  }
}

for (const line of lines) {
  const messageMatch = line.match(messagePattern);
  if (messageMatch) {
    pushCurrent();
    const [, dateLabel, timeLabel, senderName, body] = messageMatch;
    current = {
      id: `msg_${String(messages.length + 1).padStart(6, "0")}`,
      sender: senderFor(senderName),
      senderName,
      timestampText: `${dateLabel}, ${timeLabel}`,
      dateLabel,
      timeLabel,
      text: body,
    };
    continue;
  }

  const systemMatch = line.match(systemPattern);
  if (systemMatch) {
    pushCurrent();
    const [, dateLabel, timeLabel, body] = systemMatch;
    current = {
      id: `msg_${String(messages.length + 1).padStart(6, "0")}`,
      sender: "system",
      senderName: "System",
      timestampText: `${dateLabel}, ${timeLabel}`,
      dateLabel,
      timeLabel,
      text: body,
    };
    continue;
  }

  if (current && line.length > 0) {
    current.text += `\n${line}`;
  } else if (line.length > 0) {
    unparsedLines += 1;
  }
}

pushCurrent();

const archive = {
  contactName: myName,
  exportTimezoneNote: "Timestamps are displayed exactly as exported from the Android chat export.",
  parserReport: {
    messageCount: messages.length,
    firstTimestamp: messages[0]?.timestampText || null,
    lastTimestamp: messages.at(-1)?.timestampText || null,
    unparsedLines,
    senders: [...new Set(messages.map((message) => message.senderName))],
  },
  messages,
};

await writeFile(outputPath, `${JSON.stringify(archive, null, 2)}\n`);
console.log(JSON.stringify(archive.parserReport, null, 2));
