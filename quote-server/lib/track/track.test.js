const db = require("../db");
const { getSymbols } = require("./track");

beforeAll(async () => {
    db.begin();
    let q;

    q = await db.query("UPDATE quoteTracking SET lastUsed=NOW() WHERE symbol='f'");
    if (q.affectedRows === 0) {
        await db.query("INSERT INTO quoteTracking (assetClass, symbol, lastUsed) VALUES ('equity', 'f', NOW())");
    }
    q = await db.query("UPDATE quoteTracking SET lastUsed=NOW() WHERE symbol='bitcoin'");
    if (q.affectedRows === 0) {
        await db.query("INSERT INTO quoteTracking (assetClass, symbol, lastUsed) VALUES ('crypto', 'bitcoin', NOW())");
    }
    q = await db.query("UPDATE quoteTracking SET lastUsed=NOW() WHERE symbol='eur'");
    if (q.affectedRows === 0) {
        await db.query("INSERT INTO quoteTracking (assetClass, symbol, lastUsed) VALUES ('fiat', 'eur', NOW())");
    }
});
afterAll(db.close);

it("gets list of crypto symbols from database", async () => {
    const symbols = await getSymbols("crypto");
    expect(symbols).toBeDefined();
    expect(symbols.length).toBeGreaterThan(0);
});

it("gets list of equity symbols from database", async () => {
    const symbols = await getSymbols("equity");
    expect(symbols).toBeDefined();
    expect(symbols.length).toBeGreaterThan(0);
});

it("gets list of currency symbols from database", async () => {
    const symbols = await getSymbols("fiat");
    expect(symbols).toBeDefined();
    expect(symbols.length).toBeGreaterThan(0);
});
