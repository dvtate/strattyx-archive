const supertest = require("supertest");
const api = supertest(require("../app"));
const db = require("../db");
const { clearCache } = require("../quote-memory/memory-historic");
const timeout = 20 * 1000;

beforeAll(db.begin);
afterAll(db.close);

it("returns the price of a Yen between June 3rd and 5th, 2019", async () => {
    const start = Date.UTC(2019, 5, 3);
    const end = Date.UTC(2019, 5, 5);
    const ret = await api.get(`/history/fiat/jpy?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(3);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.high).toBeGreaterThan(0);
        expect(p.low).toBeGreaterThan(0);
    })
}, timeout);

it("returns the price of an Euro between Jan 1st and 31st, 2010", async () => {
    const start = Date.UTC(2010, 0, 1);
    const end = Date.UTC(2010, 0, 31);
    const ret = await api.get(`/history/fiat/eur?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(20);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.high).toBeGreaterThan(0);
        expect(p.low).toBeGreaterThan(0);
    })
}, timeout);

it("returns (no cache) the price of fiat/MXN between Jan 1st and 31st, 2015", async () => {
    await db.query("DELETE FROM quote WHERE assetClass='fiat' AND symbol='mxn'");
    clearCache("fiat", "mxn");
    const start = Date.UTC(2016, 0, 1);
    const end = Date.UTC(2016, 0, 31);
    const ret = await api.get(`/history/fiat/Mxn?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(20);
    expect(ret.body[0].ts).toBe(start);
    expect(ret.body[ret.body.length - 1].ts).toBe(end);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.high).toBeGreaterThan(0);
        expect(p.low).toBeGreaterThan(0);
    })
}, timeout);

it("returns (memory cache) the price of fiat/CZK between Jan 1st and 31st, 2015", async () => {
    const start = Date.UTC(2016, 0, 1);
    const end = Date.UTC(2016, 0, 31);
    await api.get(`/history/fiat/CZK?start=${start}&end=${end}`);
    const ret = await api.get(`/history/fiat/Czk?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(20);
    expect(ret.body[0].ts).toBe(start);
    expect(ret.body[ret.body.length - 1].ts).toBe(end);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.high).toBeGreaterThan(0);
        expect(p.low).toBeGreaterThan(0);
    })
}, timeout);

it("returns (sql cache) the price of fiat/SEK between Jan 1st and 31st, 2015", async () => {
    const start = Date.UTC(2016, 0, 1);
    const end = Date.UTC(2016, 0, 31);
    await api.get(`/history/fiat/seK?start=${start}&end=${end}`);
    clearCache("fiat", "sek");
    const ret = await api.get(`/history/fiat/Sek?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(20);
    expect(ret.body[0].ts).toBe(start);
    expect(ret.body[ret.body.length - 1].ts).toBe(end);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.high).toBeGreaterThan(0);
        expect(p.low).toBeGreaterThan(0);
    })
}, timeout);

it("returns (no cache) 50+ prices for the last 60 minutes for fiat/DKK (test must run during market open hours in Europe)", async () => {
    await db.query("DELETE FROM quote WHERE assetClass='fiat' AND symbol='DKK'");
    clearCache("fiat", "DKK");
    const end = Date.now() - 1000 * 60 * (5 * 60 - new Date().getTimezoneOffset());
    const start = end - 1000 * 60 * 60;
    const ret = await api.get(`/history/fiat/Dkk?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(50);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.high).toBeGreaterThan(0);
        expect(p.low).toBeGreaterThan(0);
    })
}, timeout);

it("returns (memory cache) 50+ prices for the last 60 minutes for fiat/BRL (test must run during market open hours in Brazil)", async () => {
    const end = Date.now() - 1000 * 60 * (5 * 60 - new Date().getTimezoneOffset());
    const start = end - 1000 * 60 * 60;
    await api.get(`/history/fiat/BRL?start=${start}&end=${end}`);
    const ret = await api.get(`/history/fiat/BRL?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(50);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.high).toBeGreaterThan(0);
        expect(p.low).toBeGreaterThan(0);
    })
}, timeout);
