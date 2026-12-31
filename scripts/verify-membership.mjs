import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import fs from "node:fs";

const groupId = process.argv[2] || "P102";

function loadCredential() {
  const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (serviceAccountPath && fs.existsSync(serviceAccountPath)) {
    return cert(JSON.parse(fs.readFileSync(serviceAccountPath, "utf8")));
  }

  return applicationDefault();
}

initializeApp({ credential: loadCredential() });
const db = getFirestore();

const VALID_ROLES = new Set(["owner", "admin", "member"]);

function validateMember(id, data, seenMemberIds) {
  const issues = [];
  const uid = String(data.uid || "").trim();
  const memberId = String(data.memberId || "").trim();
  const email = String(data.email || "").trim();
  const role = String(data.role || "").trim();

  if (!uid) issues.push("missing uid");
  if (uid && uid !== id) issues.push(`uid ${uid} does not match document id`);
  if (!email) issues.push("missing email");
  if (!memberId) issues.push("missing memberId");
  if (memberId && seenMemberIds.has(memberId)) issues.push(`duplicate memberId ${memberId}`);
  if (memberId) seenMemberIds.add(memberId);
  if (!VALID_ROLES.has(role)) issues.push(`invalid role ${role || "<empty>"}`);

  return issues;
}

async function main() {
  const snapshot = await db.collection(`groups/${groupId}/members`).get();
  const seenMemberIds = new Set();
  const invalid = [];

  for (const member of snapshot.docs) {
    const issues = validateMember(member.id, member.data(), seenMemberIds);
    if (issues.length) invalid.push({ id: member.id, issues });
  }

  console.log(`membership verification for group ${groupId}`);
  console.log(`mode: dry-run, reads only, writes: 0`);
  console.log(`members scanned: ${snapshot.size}`);

  if (!invalid.length) {
    console.log("result: all member documents have valid identity and role fields");
    return;
  }

  console.log(`result: ${invalid.length} member documents need manual review`);
  for (const item of invalid) {
    console.log(`- ${item.id}: ${item.issues.join(", ")}`);
  }
  process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
