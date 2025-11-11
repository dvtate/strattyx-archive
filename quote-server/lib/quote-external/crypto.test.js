const { getQuotesExternalCrypto, getQuoteHistoricExternalCrypto, getHistoryExternalCrypto } = require("./crypto");
const timeout = 60 * 1000;

it("gets quotes for bitcoin and ethereum", async () => {
    const quotes = await getQuotesExternalCrypto(["bitcoin", "ethereum"]);
    expect(quotes).toBeDefined();
    expect(quotes.length).toBe(2);
    expect(quotes[0].symbol.toLowerCase()).toBe("bitcoin");
    expect(quotes[0].price).toBeGreaterThan(0);
    expect(quotes[0].ts).toBeGreaterThan(0);
    expect(quotes[1].symbol.toLowerCase()).toBe("ethereum");
    expect(quotes[1].price).toBeGreaterThan(0);
    expect(quotes[1].ts).toBeGreaterThan(0);
}, timeout);

it("gets a quote for BCH from 2 months ago", async () => {
    const quotes = await getQuoteHistoricExternalCrypto("bitcoin-cash", Date.now() - 1000 * 60 * 60 * 24 * 30.5 * 2);
    expect(quotes).toBeDefined();
    expect(quotes.price).toBeGreaterThan(0);
}, timeout);

it("gets bitcoin history from 2019-01-01 to 2019-01-03", async () => {
    const quotes = await getHistoryExternalCrypto("bitcoin", Date.UTC(2019, 0, 1), Date.UTC(2019, 0, 3));
    expect(quotes).toBeDefined();
    expect(quotes.length).toBe(3);
    quotes.forEach(q => {
        expect(q.ts).toBeDefined();
        expect(q.ts).toBeGreaterThanOrEqual(Date.UTC(2019, 0, 1));
        expect(q.ts).toBeLessThanOrEqual(Date.UTC(2019, 0, 3));
        expect(q.price).toBeDefined();
        expect(q.price).toBeGreaterThan(0);
        expect(q.marketCap).toBeDefined();
        expect(q.marketCap).toBeGreaterThan(0);
        expect(q.volume).toBeDefined();
        expect(q.volume).toBeGreaterThan(0);
    });
}, timeout);

it("returns symbols in the right order", async () => {
    const quotes = await getQuotesExternalCrypto(["bitcoin", "dkjfdkf4f", "ethereum"]);
    expect(quotes).toBeDefined();
    expect(quotes.length).toBe(2);
    expect(quotes[0].symbol.toLowerCase()).toBe("bitcoin");
    expect(quotes[0].price).toBeGreaterThan(0);
    expect(quotes[0].ts).toBeGreaterThan(0);
    expect(quotes[1].symbol.toLowerCase()).toBe("ethereum");
    expect(quotes[1].price).toBeGreaterThan(0);
    expect(quotes[1].ts).toBeGreaterThan(0);
}, timeout);
