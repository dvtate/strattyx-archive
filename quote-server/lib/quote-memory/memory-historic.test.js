const { getHistoricQuoteMemory, mergeMemory } = require("./memory-historic");

it("creates a symbol cache", () => {
    const entry1 = { ts: Date.now(), low: 1, high: 2, price: 4, volume: 10 }
    mergeMemory("equity", "aapl1", [entry1]);
    const found = getHistoricQuoteMemory("equity", "AAPL1", Date.now() - 1000 * 60 * 5);
    expect(found).toBeDefined();
    expect(found).toEqual(entry1);
});

it("merges new data to the cache", () => {
    const now = Date.now();
    const entry1 = { ts: now - 1000 * 60, low: 1, high: 2, price: 4, volume: 10 };
    mergeMemory("equity", "aapl2", [entry1]);

    const entry2 = { ts: now, low: 11, high: 12, price: 14, volume: 110 };
    mergeMemory("equity", "aapl2", [entry2]);

    const found1 = getHistoricQuoteMemory("equity", "AAPL2", entry1.ts);
    expect(found1).toEqual(entry1);

    const found2 = getHistoricQuoteMemory("equity", "AAPL2", entry2.ts);
    expect(found2).toEqual(entry2);
});

it("finds the closest quote", () => {
    const now = Date.now();
    const data = [
        { ts: now - 5000 * 60, low: 1, high: 2, price: 4, volume: 10 },
        { ts: now - 4000 * 60, low: 11, high: 12, price: 14, volume: 110 },
        { ts: now - 3000 * 60, low: 21, high: 22, price: 24, volume: 210 },
        { ts: now - 2000 * 60, low: 31, high: 32, price: 34, volume: 310 },
        { ts: now - 1000 * 60, low: 41, high: 42, price: 44, volume: 410 },
    ];

    mergeMemory("equity", "Aapl3", data);

    let found;
    found = getHistoricQuoteMemory("equity", "AAPL3", data[0].ts);
    expect(found).toEqual(data[0]);
    found = getHistoricQuoteMemory("equity", "AAPL3", data[1].ts + 300);
    expect(found).toEqual(data[1]);
    found = getHistoricQuoteMemory("equity", "AAPL3", data[2].ts - 300);
    expect(found).toEqual(data[2]);
    found = getHistoricQuoteMemory("equity", "AAPL3", data[4].ts + 1);
    expect(found).toEqual(data[4]);
});

it("ignores very old cache", () => {
    const entry1 = { ts: Date.now() - 1000 * 60 * 60 * 24 * 5, low: 1, high: 2, price: 4, volume: 10 };
    mergeMemory("equity", "AAPL4", [entry1]);
    const found = getHistoricQuoteMemory("equity", "aapl4", Date.now());
    expect(found).toBeUndefined();
});

it("updates the most recent cache ts", () => {
    const entry1 = { ts: Date.now() - 1000 * 60 * 60 * 24 * 5, low: 1, high: 2, price: 4, volume: 10 };
    mergeMemory("equity", "AAPL4", [entry1]);
    const entry2 = { ts: Date.now(), low: 1, high: 2, price: 4, volume: 10 };
    mergeMemory("equity", "AAPL4", [entry2]);
    const entry3 = { ts: Date.now() - 1000 * 60 * 60 * 24 * 15, low: 1, high: 2, price: 4, volume: 10 };
    mergeMemory("equity", "AAPL4", [entry3]);

    const found = getHistoricQuoteMemory("equity", "aapl4", Date.now() - 1000 * 60 * 5);
    expect(found).toEqual(entry2);
});
