const api = require('supertest')(require("../../"));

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

it("lists equities", async () => {
    const getList = await api.get("/symbol/list/asset/equity?q=advanced")
        .set("Authorization", auth)
    expect(getList.status).toBe(200);
    expect(getList.body).toBeDefined();
    expect(getList.body.length).toBeGreaterThan(4);
});

it("lists cryptocurrencies", async () => {
    const getList = await api.get("/symbol/list/asset/crypto?q=ethereum")
        .set("Authorization", auth)
    expect(getList.status).toBe(200);
    expect(getList.body).toBeDefined();
    expect(getList.body.length).toBeGreaterThan(10);
});

it("lists fiat currencies", async () => {
    const getList = await api.get("/symbol/list/asset/fiat?q=ca")
        .set("Authorization", auth)
    expect(getList.status).toBe(200);
    expect(getList.body).toBeDefined();
    expect(getList.body.length).toBeGreaterThan(10);
});

it("returns error without query", async () => {
    const getList = await api.get("/symbol/list/asset/fiat")
        .set("Authorization", auth)
    expect(getList.status).toBe(400);
    const getList2 = await api.get("/symbol/list/firm/paper?q=")
        .set("Authorization", auth)
    expect(getList2.status).toBe(400);
});

it("lists by firm - equity", async () => {
    const getList = await api.get("/symbol/list/firm/robinhood?q=advanced")
        .set("Authorization", auth)
    expect(getList.status).toBe(200);
    expect(getList.body).toBeDefined();
    expect(getList.body.length).toBeGreaterThan(4);
});

it("lists by firm - crypto", async () => {
    const getList = await api.get("/symbol/list/firm/coinbase?q=ethereum")
        .set("Authorization", auth)
    expect(getList.status).toBe(200);
    expect(getList.body).toBeDefined();
    expect(getList.body.length).toBeGreaterThan(1);
});

it("returns error for invalid type or asset class", async () => {
    const getList = await api.get("/symbol/list/something/fiat")
        .set("Authorization", auth)
    expect(getList.status).toBe(400);
    const getList2 = await api.get("/symbol/list/asset/something?q=ca")
        .set("Authorization", auth)
    expect(getList2.status).toBe(400);
});
