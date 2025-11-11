const db = require("../db");
const { trackEquity } = require("./equity");
const timeout = 60 * 1000;

beforeAll(async () => {
    db.begin();
    const q = await db.query("UPDATE quoteTracking SET lastUsed=NOW() WHERE symbol='f'");
    if (q.affectedRows === 0) {
        await db.query("INSERT INTO quoteTracking (assetClass, symbol, lastUsed) VALUES ('equity', 'f', NOW())");
    }
}, timeout);
afterAll(db.close);

it("gets live quote of Ford", async () => {
    const quotes = await trackEquity("F");
    expect(quotes).toBeDefined();
    expect(quotes.price).toBeGreaterThan(0);
}, timeout);

it("performs a full load", async () => {
    const result = await trackEquity();
    expect(result).toBeGreaterThan(0);
}, timeout);
