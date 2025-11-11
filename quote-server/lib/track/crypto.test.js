const db = require("../db");
const { trackCrypto } = require("./crypto");
const timeout = 15 * 1000;

beforeAll(async () => {
    db.begin();
    const q = await db.query("UPDATE quoteTracking SET lastUsed=NOW() WHERE symbol='bitcoin'");
    if (q.affectedRows === 0) {
        await db.query("INSERT INTO quoteTracking (assetClass, symbol, lastUsed) VALUES ('crypto', 'bitcoin', NOW())");
    }
});
afterAll(db.close);

it("gets live quote of ethereum-classic", async () => {
    const quotes = await trackCrypto("ethereum-classic");
    expect(quotes).toBeDefined();
    expect(quotes.price).toBeGreaterThan(0);
}, timeout);

it("performs a full load", async () => {
    const result = await trackCrypto();
    expect(result).toBeGreaterThan(0);
}, timeout);
