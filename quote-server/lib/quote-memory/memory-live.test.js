const { getLiveQuoteMemory, saveLiveQuoteMemory } = require("./memory-live");

it("creates a symbol cache", () => {
    const entry1 = { ts: Date.now(), low: 1, high: 2, price: 4, volume: 10 }
    saveLiveQuoteMemory("equity", "aapl1", entry1);
    const found = getLiveQuoteMemory("equity", "AAPL1");
    expect(found).toBeDefined();
    expect(found).toEqual(entry1);
});

it("uses the cache if within 1 minute", () => {
    const entry1 = { ts: Date.now() - 1000 * 60, low: 1, high: 2, price: 4, volume: 10 }
    saveLiveQuoteMemory("equity", "aapl5", entry1);
    const found = getLiveQuoteMemory("equity", "aApl5");
    expect(found).toBeDefined();
    expect(found).toEqual(entry1);
});

it("replaces data in the cache", () => {
    const now = Date.now();
    const entry1 = { ts: now, low: 1, high: 2, price: 4, volume: 10 };
    saveLiveQuoteMemory("equity", "aapl2", entry1);

    const entry2 = { ts: now, low: 11, high: 12, price: 14, volume: 110 };
    saveLiveQuoteMemory("equity", "aapl2", entry2);

    const found = getLiveQuoteMemory("equity", "AAPL2");
    expect(found).toEqual(entry2);
});

it("ignores very old cache", () => {
    // 5 minutes ago is too long
    const entry1 = { ts: Date.now() - 1000 * 60 * 5, low: 1, high: 2, price: 4, volume: 10 };
    saveLiveQuoteMemory("equity", "AAPL4", entry1);
    const found = getLiveQuoteMemory("equity", "aapl4");
    expect(found).toBeUndefined();
});
