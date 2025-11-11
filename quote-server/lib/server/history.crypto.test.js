const supertest = require("supertest");
const api = supertest(require("../app"));
const db = require("../db");
const { clearCache } = require("../quote-memory/memory-historic");
const timeout = 20 * 1000;

beforeAll(db.begin);
afterAll(db.close);

it("returns the price of a bitcoin between 2019-01-01 and 2019-01-03", async () => {
    const start = Date.UTC(2019, 0, 1);
    const end = Date.UTC(2019, 0, 3);
    const ret = await api.get(`/history/crypto/bitcoin?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(3);
    expect(ret.body[0].ts).toBe(start);
    expect(ret.body[ret.body.length - 1].ts).toBe(end);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.marketCap).toBeGreaterThan(0);
        expect(p.volume).toBeGreaterThan(0);
    })
}, timeout);

it("returns (no cache) the price of ecash between Jan 1st and 31st, 2015", async () => {
    await db.query("DELETE FROM quote WHERE assetClass='crypto' AND symbol='ethereum-cash'");
    clearCache("crypto", "ethereum-cash");
    const start = Date.UTC(2016, 0, 1);
    const end = Date.UTC(2016, 0, 31);
    const ret = await api.get(`/history/crypto/ethereum-cash?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(30);
    expect(ret.body[0].ts).toBe(start);
    expect(ret.body[ret.body.length - 1].ts).toBe(end);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.marketCap).toBeGreaterThan(0);
        expect(p.volume).toBeGreaterThan(0);
    })
}, timeout);

it("returns (memory cache) the price of crypto/ety between Jan 1st and 31st, 2015", async () => {
    const start = Date.UTC(2016, 0, 1);
    const end = Date.UTC(2016, 0, 31);
    await api.get(`/history/crypto/ethereum-cloud?start=${start}&end=${end}`);
    const ret = await api.get(`/history/crypto/ethereum-cloud?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(30);
    expect(ret.body[0].ts).toBe(start);
    expect(ret.body[ret.body.length - 1].ts).toBe(end);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.marketCap).toBeGreaterThan(0);
        expect(p.volume).toBeGreaterThan(0);
    })
}, timeout);

it("returns (sql cache) the price of crypto/etg between Jan 1st and 31st, 2015", async () => {
    const start = Date.UTC(2016, 0, 1);
    const end = Date.UTC(2016, 0, 31);
    await api.get(`/history/crypto/ethereum-gold?start=${start}&end=${end}`);
    clearCache("crypto", "ethereum-gold");
    const ret = await api.get(`/history/crypto/ethereum-gold?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(30);
    expect(ret.body[0].ts).toBe(start);
    expect(ret.body[ret.body.length - 1].ts).toBe(end);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.marketCap).toBeGreaterThan(0);
        expect(p.volume).toBeGreaterThan(0);
    })
}, timeout);

it("returns 10+ prices for the last 60 minutes for crypto/bitcoin", async () => {
    const end = Date.now()
    const start = end - 1000 * 60 * 60;
    const ret = await api.get(`/history/crypto/bitcoin?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(10);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.marketCap).toBeGreaterThan(0);
        expect(p.volume).toBeGreaterThan(0);
    })
}, timeout);

it("returns (memory cache) 10+ prices for the last 60 minutes for crypto/etg", async () => {
    const end = Date.now()
    const start = end - 1000 * 60 * 60;
    await api.get(`/history/crypto/etg?start=${start}&end=${end}`);
    const ret = await api.get(`/history/crypto/etg?start=${start}&end=${end}`);
    expect(ret.status).toBe(200);
    expect(ret.body).toBeDefined();
    expect(ret.body.length).toBeGreaterThanOrEqual(10);
    ret.body.forEach(p => {
        expect(p.ts).toBeGreaterThanOrEqual(start);
        expect(p.ts).toBeLessThanOrEqual(end);
        expect(p.price).toBeGreaterThan(0);
        expect(p.marketCap).toBeGreaterThan(0);
        expect(p.volume).toBeGreaterThan(0);
    })
}, timeout);
