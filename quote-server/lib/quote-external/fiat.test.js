const { getQuotesExternalFiat, getQuoteHistoricExternalFiat } = require("./fiat");
const timeout = 1000 * 15;

it("gets quotes for CHF and GBP", async () => {
    const quotes = await getQuotesExternalFiat(["CHF", "GBP"]);
    expect(quotes).toBeDefined();
    expect(quotes.length).toBe(2);
    expect(quotes[0].symbol.toLowerCase()).toBe("chf");
    expect(quotes[0].price).toBeGreaterThan(0);
    expect(quotes[0].ts).toBeGreaterThan(0);
    expect(quotes[1].symbol.toLowerCase()).toBe("gbp");
    expect(quotes[1].price).toBeGreaterThan(0);
    expect(quotes[1].ts).toBeGreaterThan(0);
}, timeout);

it("gets a quote for Ruble from 2 months ago", async () => {
    const quote = await getQuoteHistoricExternalFiat("RUB", Date.now() - 1000 * 60 * 60 * 24 * 30.5 * 2);
    expect(quote).toBeDefined();
    expect(quote.price).toBeGreaterThan(0);
}, timeout);

it("gets Euro history from 2019-01-08 to 2019-01-10", async () => {
    const quotes = await getQuoteHistoricExternalFiat("EUR", Date.UTC(2019, 0, 8), Date.UTC(2019, 0, 10));
    expect(quotes).toBeDefined();
    expect(quotes.length).toBe(3);
    quotes.forEach(q => {
        expect(q.ts).toBeDefined();
        expect(q.ts).toBeGreaterThanOrEqual(Date.UTC(2019, 0, 8));
        expect(q.ts).toBeLessThanOrEqual(Date.UTC(2019, 0, 10));
        expect(q.price).toBeDefined();
        expect(q.price).toBeGreaterThan(0);
    });
}, timeout);

it("returns the symbols in the right place", async () => {
    const quotes = await getQuotesExternalFiat(["CHF", "WWW", "GBP"]);
    expect(quotes).toBeDefined();
    expect(quotes.length).toBe(2);
    expect(quotes[0].symbol.toLowerCase()).toBe("chf");
    expect(quotes[0].price).toBeGreaterThan(0);
    expect(quotes[0].ts).toBeGreaterThan(0);
    expect(quotes[1].symbol.toLowerCase()).toBe("gbp");
    expect(quotes[1].price).toBeGreaterThan(0);
    expect(quotes[1].ts).toBeGreaterThan(0);
}, timeout);
