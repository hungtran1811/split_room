import { beforeEach, describe, expect, it, vi } from "vitest";

const firestoreMocks = vi.hoisted(() => ({
  addDoc: vi.fn(),
  collection: vi.fn(() => "EXPENSES_COLLECTION"),
  deleteDoc: vi.fn(),
  doc: vi.fn(),
  getDocs: vi.fn(),
  onSnapshot: vi.fn(),
  orderBy: vi.fn((field, direction) => ({ field, direction })),
  query: vi.fn((...constraints) => constraints),
  serverTimestamp: vi.fn(() => "SERVER_TIMESTAMP"),
  updateDoc: vi.fn(),
  where: vi.fn((field, operator, value) => ({ field, operator, value })),
}));

vi.mock("../src/config/firebase.js", () => ({ db: {} }));
vi.mock("../src/services/live-data-hub.js", () => ({
  clearHistoricalCache: vi.fn(),
}));
vi.mock("firebase/firestore", () => firestoreMocks);

import { fetchExpensesByPeriod } from "../src/services/expense.service.js";

describe("expense period queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    firestoreMocks.getDocs.mockResolvedValue({
      docs: [
        {
          id: "expense-1",
          data: () => ({ date: "2026-08-15", amount: 100000 }),
        },
      ],
    });
  });

  it("queries only the requested month instead of loading all expenses", async () => {
    const rows = await fetchExpensesByPeriod("P102", "2026-08");

    expect(rows).toEqual([
      { id: "expense-1", date: "2026-08-15", amount: 100000 },
    ]);
    expect(firestoreMocks.where).toHaveBeenNthCalledWith(
      1,
      "date",
      ">=",
      "2026-08-01",
    );
    expect(firestoreMocks.where).toHaveBeenNthCalledWith(
      2,
      "date",
      "<",
      "2026-09-01",
    );
    expect(firestoreMocks.orderBy).toHaveBeenNthCalledWith(1, "date", "desc");
    expect(firestoreMocks.orderBy).toHaveBeenNthCalledWith(2, "createdAt", "desc");
    expect(firestoreMocks.getDocs).toHaveBeenCalledOnce();
  });
});
