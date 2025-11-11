const trackModule = require("../quote-external/equity");
const spygetQuotesExternalEquity = jest.spyOn(trackModule, "getQuotesExternalEquity");
const supertest = require("supertest");
const api = supertest(require("../app"));
const db = require("../db");
const timeout = 20 * 1000;

beforeAll(db.begin);
afterAll(db.close);

it("returns the price of a bitcoin", async () => {
    const ret = await api.get(`/quote/crypto/bitcoin`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.price).toBeGreaterThan(0);
}, timeout);

it("returns the price of a Cisco share", async () => {
    const ret = await api.get(`/quote/equity/csco`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.price).toBeGreaterThan(0);
}, timeout);

it("returns the price of a Yen", async () => {
    const ret = await api.get(`/quote/fiat/jpy`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.price).toBeGreaterThan(0);
}, timeout);

it("returns the price of a Disney share using cache", async () => {
    const callsBefore = spygetQuotesExternalEquity.mock.calls.length;
    const ret1 = await api.get(`/quote/equity/dis`);
    const ret2 = await api.get(`/quote/equity/dIS`);
    const callsAfter = spygetQuotesExternalEquity.mock.calls.length;
    expect(ret2.status).toBe(200);
    expect(ret2.body).toBeDefined();
    expect(ret2.body.price).toBe(ret1.body.price);
    // only one actual call to AV, the other should have been a cache hit
    // it could have been 0 too, if the cache was hit in the first attempt too
    expect(callsAfter - callsBefore).toBeLessThan(2);
}, timeout);

it("only uses external API once for 2 parallel requests", async () => {
    const api2 = supertest(require("../app"));
    const callsBefore = spygetQuotesExternalEquity.mock.calls.length;
    const ret1 = api.get("/quote/equity/cmg");
    const ret2 = api2.get("/quote/equity/cmg");
    const resolve1 = await ret1;
    const resolve2 = await ret2;
    const callsAfter = spygetQuotesExternalEquity.mock.calls.length;
    expect(resolve1.status).toBe(200);
    expect(resolve1.body).toBeDefined();
    expect(resolve1.body.price).toBeGreaterThan(0);
    expect(resolve2.status).toBe(200);
    expect(resolve2.body).toBeDefined();
    expect(resolve2.body.price).toBeGreaterThan(0);
    expect(callsAfter - callsBefore).toBeLessThan(2);
}, timeout);
