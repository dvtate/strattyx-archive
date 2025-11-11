const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-market-lease1",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};
const strategy1 = {
    description: "Buys when it's low, sells when it's high",
    symbol: "ABC",
    symbolType: "equity",
    buyCondition: "1 now +",
    sellCondition: "2 now -",
    buyQuantity: 1,
    sellQuantity: 1,
    buyUnit: "shares",
    sellUnit: "shares",
    duration: 1000 * 60 * 60 * 24 * 30,
};

beforeAll(async () => {
    user1.token = (await api.post("/signup?test=1").send(user1)).text;
    strategy1.accountId = await getPaperAccountId(user1.token);
    strategy1.strategyId = (await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`))
        .text;
    await api
        .post("/market/offer")
        .send({ strategyId: strategy1.strategyId, description: "Best strategy", price: 1.25 })
        .set("Authorization", `Bearer ${user1.token}`);
});
afterAll(() => api.delete("/user/test").set("Authorization", `Bearer ${user1.token}`));

const getPaperAccountId = async (token) => {
    const getAccounts = await api.get("/user/accounts").set("Authorization", `Bearer ${token}`);
    return getAccounts.body.find(acct => acct.firm === "paper").accountId;
}

it("leases a strategy", async () => {
    const user2 = {
        firstName: "Test-market-lease2",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };
    user2.token = (await api.post("/signup?test=1").send(user2)).text;

    const res = await api
        .post("/market/lease")
        .send({ strategyId: strategy1.strategyId, accountId: await getPaperAccountId(user2.token) })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(Number(res.text)).toBeGreaterThan(0);
});

it("doesn't lease a strategy with wrong parameters", async () => {
    const user2 = {
        firstName: "Test-market-lease3",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };
    user2.token = (await api.post("/signup?test=1").send(user2)).text;

    let res;

    res = await api.post("/market/lease")
        .send({ accountId: await getPaperAccountId(user2.token) })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.status).toBe(400);

    res = await api.post("/market/lease")
        .send({ strategyId: 438975439875, accountId: await getPaperAccountId(user2.token) })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.status).toBe(400);

    res = await api.post("/market/lease")
        .send({ strategyId: strategy1.strategyId, accountId: 456436534 })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.status).toBe(400);

    res = await api.post("/market/lease")
        .send({ strategyId: strategy1.strategyId })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.status).toBe(400);
});

it("doesn't duplicate when leasing twice", async () => {
    const user2 = {
        firstName: "Test-market-lease4",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };
    user2.token = (await api.post("/signup?test=1").send(user2)).text;

    const res = await api
        .post("/market/lease")
        .send({ strategyId: strategy1.strategyId, accountId: await getPaperAccountId(user2.token) })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(Number(res.text)).toBeGreaterThan(0);

    const res2 = await api
        .post("/market/lease")
        .send({ strategyId: strategy1.strategyId, accountId: await getPaperAccountId(user2.token) })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res2.status).toBe(200);
    expect(res2.text).toBeDefined();
    expect(Number(res2.text)).toBeGreaterThan(0);
    expect(Number(res2.text)).toBe(Number(res.text));
});
