const trackModule = require("../quote-external/equity");
const spygetQuoteHistoricExternalEquity = jest.spyOn(trackModule, "getQuoteHistoricExternalEquity");
const supertest = require("supertest");
const api = supertest(require("../app"));
const db = require("../db");
const timeout = 20 * 1000;

beforeAll(db.begin);
afterAll(db.close);

it("returns the price of a bitcoin 5 days ago", async () => {
    const time = Date.now() - 1000 * 60 * 60 * 24 * 5;
    const ret = await api.get(`/quote/crypto/bitcoin/${time}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.price).toBeGreaterThan(0);
    expect(ret.body.volume).toBeGreaterThan(0);
    expect(ret.body.marketCap).toBeGreaterThan(0);
}, timeout);

it("returns the price of a Cisco share 5 days ago", async () => {
    const time = Date.now() - 1000 * 60 * 60 * 24 * 5;
    const ret = await api.get(`/quote/equity/csco/${time}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.price).toBeGreaterThan(0);
}, timeout);

it("returns the price of a Yen 5 days ago", async () => {
    const time = Date.now() - 1000 * 60 * 60 * 24 * 5;
    const ret = await api.get(`/quote/fiat/jpy/${time}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.price).toBeGreaterThan(0);
}, timeout);

it("returns the price of a Disney share 5 days ago using cache", async () => {
    const now = new Date();
    now.setUTCHours(15, 0, 0, 0); // let's set the time to during market open hours
    if (now.getDay() === 4 || now.getDay() === 5) { // thu/fri, will fall on sat/sun
        now.setDate(now.getDate() - 2);
    }
    const time = now.getTime() - 1000 * 60 * 60 * 24 * 5;
    const callsBefore = spygetQuoteHistoricExternalEquity.mock.calls.length;
    const ret1 = await api.get(`/quote/equity/dis/${time}`);
    const ret2 = await api.get(`/quote/equity/dIS/${time}`);
    const callsAfter = spygetQuoteHistoricExternalEquity.mock.calls.length;
    expect(ret2.status).toBe(200);
    expect(ret2.body).toBeDefined();
    expect(ret2.body.price).toBe(ret1.body.price);
    // only one actual call to AV, the other should have been a cache hit
    // it could have been 0 too, if the cache was hit in the first attempt too
    expect(callsAfter - callsBefore).toBeLessThan(2);
}, timeout);
