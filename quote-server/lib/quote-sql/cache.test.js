const db = require("../db");
const { mergeSql } = require("./cache");

beforeAll(db.begin);
afterAll(db.close);

it("creates a symbol cache", async () => {
    const entry1 = { ts: Date.now(), low: 1, high: 2, open: 3, close: 4, volume: 10 }
    const stats = await mergeSql("equity", "aapl1", [entry1]);
    expect(stats).toBeDefined();
    expect(stats.affectedRows).toBe(1);
});

it("merges new data to the cache", async () => {
    const now = Date.now();
    const entry1 = { ts: now - 1000 * 60, low: 1, high: 2, open: 3, close: 4, volume: 10 };
    await mergeSql("equity", "aapl2", [entry1]);

    const entry2 = { ts: now, low: 11, high: 12, open: 13, close: 14, volume: 110 };
    const stats = await mergeSql("equity", "aapl2", [entry2]);

    expect(stats.affectedRows).toBe(1);
});
