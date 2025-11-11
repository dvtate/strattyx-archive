const { getQuotesExternalEquity, getQuoteHistoricExternalEquity } = require("./equity");
const timeout = 60 * 1000;

it("gets quotes for Google and Microsoft", async () => {
    const quotes = await getQuotesExternalEquity(["goog", "msft"]);
    expect(quotes).toBeDefined();
    expect(quotes.length).toBe(2);
    expect(quotes[0].symbol.toLowerCase()).toBe("goog");
    expect(quotes[0].price).toBeGreaterThan(0);
    expect(quotes[0].ts).toBeGreaterThan(0);
    expect(quotes[1].symbol.toLowerCase()).toBe("msft");
    expect(quotes[1].price).toBeGreaterThan(0);
    expect(quotes[1].ts).toBeGreaterThan(0);
}, timeout);

it("gets a quote for McDonalds from 2 months ago", async () => {
    const quotes = await getQuoteHistoricExternalEquity("MCD", Date.now() - 1000 * 60 * 60 * 24 * 30.5 * 2);
    expect(quotes).toBeDefined();
    expect(quotes.price).toBeGreaterThan(0);
    expect(quotes.high).toBeGreaterThan(0);
    expect(quotes.low).toBeGreaterThan(0);
    expect(quotes.volume).toBeGreaterThan(0);
}, timeout);

it("gets Sony history from 2019-01-08 to 2019-01-10", async () => {
    const quotes = await getQuoteHistoricExternalEquity("SNE", Date.UTC(2019, 0, 8), Date.UTC(2019, 0, 10));
    expect(quotes).toBeDefined();
    expect(quotes.length).toBe(3);
    quotes.forEach(q => {
        expect(q.ts).toBeDefined();
        expect(q.ts).toBeGreaterThanOrEqual(Date.UTC(2019, 0, 8));
        expect(q.ts).toBeLessThanOrEqual(Date.UTC(2019, 0, 10));
        expect(q.price).toBeDefined();
        expect(q.price).toBeGreaterThan(0);
        expect(q.high).toBeDefined();
        expect(q.high).toBeGreaterThan(0);
        expect(q.low).toBeDefined();
        expect(q.low).toBeGreaterThan(0);
        expect(q.volume).toBeDefined();
        expect(q.volume).toBeGreaterThan(0);
    });
}, timeout);

it("returns symbols in the right order", async () => {
    const quotes = await getQuotesExternalEquity(["goog", "piss", "msft"]);
    expect(quotes).toBeDefined();
    expect(quotes.length).toBe(2);
    expect(quotes[0].symbol.toLowerCase()).toBe("goog");
    expect(quotes[0].price).toBeGreaterThan(0);
    expect(quotes[0].ts).toBeGreaterThan(0);
    expect(quotes[1].symbol.toLowerCase()).toBe("msft");
    expect(quotes[1].price).toBeGreaterThan(0);
    expect(quotes[1].ts).toBeGreaterThan(0);
}, timeout);
