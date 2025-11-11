const api = require('supertest')(require("../../"));
const timeout = 30000;

const user1 = {
    firstName: "Test-symbol-list",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};
let auth;
beforeAll(async () => {
    const res = await api.post("/signup?test=1").send(user1);
    auth = `Bearer ${res.text}`;
});
afterAll(async () => {
    await api.delete("/user/test")
        .set("Authorization", auth)
});

it("Quotes the price of a Bitcoin", async () => {
    const quote = await api
        .get("/symbol/quote/crypto?q=bitcoin")
        .set("Authorization", auth);
    expect(quote.status).toBe(200);
    expect(quote.body).toBeDefined();
    expect(+quote.body.quoteLow24h).toBeGreaterThan(0);
    expect(+quote.body.quoteHigh24h).toBeGreaterThan(0);
}, 30000);

it("Quotes the price of a Google share", async () => {
    const quote = await api
        .get("/symbol/quote/equity?q=GOOG")
        .set("Authorization", auth);
    expect(quote.status).toBe(200);
    expect(quote.body).toBeDefined();
    expect(+quote.body.quotePrice).toBeGreaterThan(0);
    expect(quote.body.quoteEvent).toBeDefined();
}, timeout);

it("Quotes the price of a Swiss Franc", async () => {
    const quote = await api
        .get("/symbol/quote/fiat?q=CHF")
        .set("Authorization", auth);
    expect(quote.status).toBe(200);
    expect(quote.body).toBeDefined();
    expect(+quote.body.quotePrice).toBeGreaterThan(0);
}, timeout);

it("Quotes the price of an Ethereum using cache", async () => {
    await api
        .get("/symbol/quote/crypto?q=ethereum")
        .set("Authorization", auth);
    const quote = await api
        .get("/symbol/quote/crypto?q=ethereum")
        .set("Authorization", auth);
    expect(quote.status).toBe(200);
    expect(quote.body).toBeDefined();
    expect(+quote.body.quoteLow24h).toBeGreaterThan(0);
    expect(+quote.body.quoteHigh24h).toBeGreaterThan(0);
}, timeout);

it("Quotes the price of an Exxon share using cache", async () => {
    await api
        .get("/symbol/quote/equity?q=XOM")
        .set("Authorization", auth);
    const quote = await api
        .get("/symbol/quote/equity?q=XOM")
        .set("Authorization", auth);
    expect(quote.status).toBe(200);
    expect(quote.body).toBeDefined();
    expect(+quote.body.quotePrice).toBeGreaterThan(0);
    expect(quote.body.quoteEvent).toBeDefined();
}, timeout);

it("Quotes the price of an Euro using cache", async () => {
    await api
        .get("/symbol/quote/fiat?q=EUR")
        .set("Authorization", auth);
    const quote = await api
        .get("/symbol/quote/fiat?q=EUR")
        .set("Authorization", auth);
    expect(quote.status).toBe(200);
    expect(quote.body).toBeDefined();
    expect(+quote.body.quotePrice).toBeGreaterThan(0);
}, timeout);

it("Returns error for quoting invalid crypto", async () => {
    const quote = await api
        .get("/symbol/quote/crypto?q=k342kjh34mm3b")
        .set("Authorization", auth);

    expect(quote.status).toBe(400);
}, timeout);

it("Returns error for quoting invalid equity", async () => {
    const quote = await api
        .get("/symbol/quote/equity?q=PISS")
        .set("Authorization", auth);
    expect(quote.status).toBe(400);
}, timeout);

it("Returns error for quoting invalid currency", async () => {
    const quote = await api
        .get("/symbol/quote/fiat?q=WWW")
        .set("Authorization", auth);
    expect(quote.status).toBe(400);
}, timeout);
