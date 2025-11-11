const supertest = require("supertest");
const api = supertest(require("../app"));
const db = require("../db");
const { clearCache } = require("../quote-memory/memory-historic");
const timeout = 20 * 1000;

beforeAll(db.begin);
afterAll(db.close);

it("returns (no cache) the price of equity/CSCO share between June 3rd and 5th, 2019", async () => {
    await db.query("DELETE FROM quote WHERE assetClass='equity' AND symbol='csco'");
    clearCache("equity", "csco");
    const start = Date.UTC(2019, 5, 3);
    const end = Date.UTC(2019, 5, 5);
    const ret = await api.get(`/history/equity/Csco?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(3);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.volume).toBeGreaterThan(0);
        expect(p.high).toBeGreaterThan(0);
        expect(p.low).toBeGreaterThan(0);
    })
}, timeout);

it("returns (memory cache) the price of equity/ko between Jan 1st and 31st, 2015", async () => {
    const start = Date.UTC(2016, 0, 1);
    const end = Date.UTC(2016, 0, 31);
    await api.get(`/history/equity/Ko?start=${start}&end=${end}`);
    const ret = await api.get(`/history/equity/kO?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(15);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.volume).toBeGreaterThan(0);
        expect(p.high).toBeGreaterThan(0);
        expect(p.low).toBeGreaterThan(0);
    })
}, timeout);

it("returns (sql cache) the price of equity/PEP between Jan 1st and 31st, 2015", async () => {
    const start = Date.UTC(2016, 0, 1);
    const end = Date.UTC(2016, 0, 31);
    await api.get(`/history/equity/Pep?start=${start}&end=${end}`);
    clearCache("equity", "pep");
    const ret = await api.get(`/history/equity/peP?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(15);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.volume).toBeGreaterThan(0);
        expect(p.high).toBeGreaterThan(0);
        expect(p.low).toBeGreaterThan(0);
    })
}, timeout);

it("returns (no cache) 50+ prices for the last 60 minutes for equity/DELL (test must run during market open hours)", async () => {
    await db.query("DELETE FROM quote WHERE assetClass='equity' AND symbol='dell'");
    clearCache("equity", "dell");
    const end = Date.now() - 1000 * 60 * (5 * 60 - new Date().getTimezoneOffset());
    const start = end - 1000 * 60 * 60;
    const ret = await api.get(`/history/equity/Dell?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(50);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.volume).toBeGreaterThan(0);
        expect(p.high).toBeGreaterThan(0);
        expect(p.low).toBeGreaterThan(0);
    })
}, timeout);

it("returns (memory cache) 50+ prices for the last 60 minutes for equity/HD (test must run during market open hours)", async () => {
    const end = Date.now() - 1000 * 60 * (5 * 60 - new Date().getTimezoneOffset());
    const start = end - 1000 * 60 * 60;
    await api.get(`/history/equity/Hd?start=${start}&end=${end}`);
    const ret = await api.get(`/history/equity/hD?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(50);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.volume).toBeGreaterThan(0);
        expect(p.high).toBeGreaterThan(0);
        expect(p.low).toBeGreaterThan(0);
    })
}, timeout);
