import { beforeEach, describe, expect, it, vi } from "vitest";

const firestoreMocks = vi.hoisted(() => ({
  getDoc: vi.fn(),
  doc: vi.fn((...segments) => segments.slice(1).join("/")),
  collection: vi.fn(),
  getDocs: vi.fn(),
}));

vi.mock("../src/config/firebase.js", () => ({ db: {} }));
vi.mock("firebase/firestore", () => firestoreMocks);

import { getDefaultGroup } from "../src/services/group.service.js";

describe("group service", () => {
  beforeEach(() => firestoreMocks.getDoc.mockReset());

  it("resolves P102 only when the existing group and membership both exist", async () => {
    firestoreMocks.getDoc
      .mockResolvedValueOnce({ exists: () => true })
      .mockResolvedValueOnce({ exists: () => true });

    await expect(getDefaultGroup({ uid: "member-uid" })).resolves.toBe("P102");
    expect(firestoreMocks.doc).toHaveBeenNthCalledWith(1, {}, "groups", "P102");
    expect(firestoreMocks.doc).toHaveBeenNthCalledWith(2, {}, "groups", "P102", "members", "member-uid");
  });

  it("does not bootstrap a missing group or member", async () => {
    firestoreMocks.getDoc.mockResolvedValueOnce({ exists: () => false });
    await expect(getDefaultGroup({ uid: "member-uid" })).rejects.toThrow("Không tìm thấy nhóm P102");

    firestoreMocks.getDoc
      .mockResolvedValueOnce({ exists: () => true })
      .mockResolvedValueOnce({ exists: () => false });
    await expect(getDefaultGroup({ uid: "member-uid" })).rejects.toThrow("chưa được thêm vào nhóm P102");
  });

  it("turns a rules denial into a membership error", async () => {
    firestoreMocks.getDoc.mockRejectedValueOnce(Object.assign(new Error("denied"), { code: "permission-denied" }));
    await expect(getDefaultGroup({ uid: "outsider-uid" })).rejects.toThrow("chưa được thêm vào nhóm P102");
  });
});
