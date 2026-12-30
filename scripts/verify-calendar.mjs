import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import fs from "node:fs";

const groupId = process.argv[2] || "P102";
const requestedUid = String(process.argv[3] || "").trim();

function loadCredential() {
  const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (serviceAccountPath && fs.existsSync(serviceAccountPath)) {
    return cert(JSON.parse(fs.readFileSync(serviceAccountPath, "utf8")));
  }

  return applicationDefault();
}

initializeApp({ credential: loadCredential() });
const db = getFirestore();

function isTimestamp(value) {
  return Boolean(value && typeof value.toDate === "function");
}

function validateCalendar(id, data, activeUids) {
  const issues = [];
  const name = String(data.name || "").trim();
  const kind = String(data.kind || "");
  const ownerUid = String(data.ownerUid || "").trim();
  const memberUids = Array.isArray(data.memberUids) ? data.memberUids : null;

  if (!name || name.length > 80) issues.push("name must contain 1-80 characters");
  if (!["private", "shared"].includes(kind)) issues.push(`invalid kind ${kind || "<empty>"}`);
  if (!ownerUid) issues.push("missing ownerUid");
  if (ownerUid && !activeUids.has(ownerUid)) issues.push(`owner ${ownerUid} is not an active group member`);
  if (!memberUids) {
    issues.push("memberUids must be an array");
  } else {
    const normalized = memberUids.map((uid) => String(uid || "").trim());
    if (normalized.some((uid) => !uid)) issues.push("memberUids contains an empty UID");
    if (new Set(normalized).size !== normalized.length) issues.push("memberUids contains duplicates");
    if (ownerUid && !normalized.includes(ownerUid)) issues.push("ownerUid is missing from memberUids");
    for (const uid of normalized) {
      if (!activeUids.has(uid)) issues.push(`member ${uid} is not an active group member`);
    }

    if (kind === "private") {
      if (id !== `private_${ownerUid}`) issues.push("private calendar id must match private_<ownerUid>");
      if (normalized.length !== 1 || normalized[0] !== ownerUid) {
        issues.push("private calendar memberUids must contain only ownerUid");
      }
    } else if (id.startsWith("private_")) {
      issues.push("shared calendar id cannot start with private_");
    }
  }
  if (!isTimestamp(data.createdAt)) issues.push("missing or invalid createdAt");
  if (!isTimestamp(data.updatedAt)) issues.push("missing or invalid updatedAt");

  return issues;
}

async function main() {
  const membersSnapshot = await db.collection(`groups/${groupId}/members`).get();
  const calendarsSnapshot = await db.collection(`groups/${groupId}/calendars`).get();
  const groupEntriesSnapshot = await db.collection(`groups/${groupId}/calendarEntries`).limit(1).get();
  const activeUids = new Set(membersSnapshot.docs.map((member) => member.id));
  const invalid = [];
  const entrySamples = [];

  if (!groupEntriesSnapshot.empty) {
    entrySamples.push({ calendar: "group", id: groupEntriesSnapshot.docs[0].id });
  }

  for (const calendar of calendarsSnapshot.docs) {
    const issues = validateCalendar(calendar.id, calendar.data(), activeUids);
    if (issues.length) invalid.push({ id: calendar.id, issues });

    const entrySnapshot = await db
      .collection(`groups/${groupId}/calendars/${calendar.id}/entries`)
      .limit(1)
      .get();
    if (!entrySnapshot.empty) {
      entrySamples.push({ calendar: calendar.id, id: entrySnapshot.docs[0].id });
    }
  }

  const missingPrivate = [...activeUids].filter(
    (uid) => !calendarsSnapshot.docs.some((calendar) => calendar.id === `private_${uid}`),
  );

  console.log(`calendar verification for group ${groupId}`);
  console.log("mode: dry-run, reads only, writes: 0");
  console.log(`members scanned: ${membersSnapshot.size}`);
  console.log(`calendars scanned: ${calendarsSnapshot.size}`);
  console.log(`representative entries readable: ${entrySamples.length}`);
  if (entrySamples.length) {
    console.log(`- entry samples: ${entrySamples.map((item) => `${item.calendar}/${item.id}`).join(", ")}`);
  }
  console.log(`private calendars missing: ${missingPrivate.length}`);
  if (missingPrivate.length) console.log(`- missing private calendars: ${missingPrivate.join(", ")}`);

  if (requestedUid) {
    console.log(`requested uid: ${requestedUid}`);
    if (!activeUids.has(requestedUid)) {
      invalid.push({ id: requestedUid, issues: ["requested UID is not an active group member"] });
    } else {
      const visible = calendarsSnapshot.docs
        .filter((calendar) => Array.isArray(calendar.data().memberUids)
          && calendar.data().memberUids.includes(requestedUid))
        .map((calendar) => calendar.id);
      console.log(`calendars containing requested uid: ${visible.length ? visible.join(", ") : "<none>"}`);
    }
  }

  if (!invalid.length) {
    console.log("result: all calendar documents have valid identity, audience, and timestamp fields");
    return;
  }

  console.log(`result: ${invalid.length} calendar or membership records need manual review`);
  for (const item of invalid) console.log(`- ${item.id}: ${item.issues.join("; ")}`);
  process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
