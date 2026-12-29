import {
  collection,
  doc,
  getDoc,
  getDocs,
  type Firestore,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "../config/firebase";
import { GROUP_ID } from "../config/constants";

function requireDb(): Firestore {
  if (!db) {
    throw new Error("Firestore chưa được cấu hình.");
  }
  return db;
}

/**
 * Resolve the fixed P102 group from existing Firestore membership.
 * Login never bootstraps a group or elevates a user.
 */
export async function getDefaultGroup(user: User): Promise<string> {
  const firestore = requireDb();
  const groupId = GROUP_ID;
  let groupSnap;
  try {
    groupSnap = await getDoc(doc(firestore, "groups", groupId));
  } catch (error) {
    if ((error as { code?: string })?.code === "permission-denied") {
      throw new Error("Tài khoản chưa được thêm vào nhóm P102. Liên hệ admin chính để được cấp quyền.");
    }
    throw error;
  }

  if (!groupSnap.exists()) {
    throw new Error("Không tìm thấy nhóm P102. Hãy kiểm tra cấu hình Firebase.");
  }

  const memberSnap = await getDoc(doc(firestore, "groups", groupId, "members", user.uid));
  if (!memberSnap.exists()) {
    throw new Error("Tài khoản chưa được thêm vào nhóm P102. Liên hệ admin chính để được cấp quyền.");
  }

  return groupId;
}

export async function getMembers(
  groupId: string,
): Promise<Array<Record<string, unknown> & { id: string }>> {
  const firestore = requireDb();
  const membersCol = collection(firestore, "groups", groupId, "members");
  const snap = await getDocs(membersCol);
  return snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
}
