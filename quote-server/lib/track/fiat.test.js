const db = require("../db");
const { trackFiat } = require("./fiat");
const timeout = 60 * 1000;

beforeAll(async () => {
    db.begin();
    const q = await db.query("UPDATE quoteTracking SET lastUsed=NOW() WHERE assetClass='fiat' AND symbol='eur'");
    if (q.affectedRows === 0) {
        await db.query("INSERT INTO quoteTracking (assetClass, symbol, lastUsed) VALUES ('fiat', 'eur', NOW())");
    }
});
afterAll(db.close);

it("gets live quote of CAD", async () => {
    const quotes = await trackFiat("CAD");
    expect(quotes).toBeDefined();
    expect(quotes.price).toBeGreaterThan(0);
}, timeout);

it("performs a full load", async () => {
    const result = await trackFiat();
    expect(result).toBeGreaterThan(0);
}, timeout);
