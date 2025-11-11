const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-market-withdraw1",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};

beforeAll(async () => {
    user1.token = (await api.post("/signup?test=1").send(user1)).text;
    user1.accountId = await getPaperAccountId(user1.token);
});
afterAll(() => api.delete("/user/test").set("Authorization", `Bearer ${user1.token}`));

const getPaperAccountId = async (token) => {
    const getAccounts = await api.get("/user/accounts").set("Authorization", `Bearer ${token}`);
    return getAccounts.body.find(acct => acct.firm === "paper").accountId;
}

it("removes a strategy from the market", async () => {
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
        accountId: user1.accountId,
    };
    const strategyId = (await api.post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`))
        .text;
    await api.post("/market/offer")
        .send({ strategyId, description: "Best strategy", price: 1.25 })
        .set("Authorization", `Bearer ${user1.token}`);

    let list = await api.post("/market/list")
        .send({ filter: [{ field: "strategyId", op: "=", value: strategyId }] })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(list.status).toBe(200);
    expect(list.body.length).toBe(1);

    const res = await api.post("/market/withdraw")
        .send({ strategyId })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.text).toBe("Strategy removed from market");
    expect(res.status).toBe(200);

    list = await api.post("/market/list")
        .send({ filter: [{ field: "strategyId", op: "=", value: strategyId }] })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(list.status).toBe(200);
    expect(list.body.length).toBe(0);
});

it("does not remove an invalid strategy", async () => {
    let res = await api.post("/market/withdraw")
        .send({ strategyId: 1234567890 })
        .set("Authorization", `Bearer ${user1.token}`)
    expect(res.status).toBe(400);

    res = await api.post("/market/withdraw")
        .set("Authorization", `Bearer ${user1.token}`)
    expect(res.status).toBe(400);
});

it("does not remove a strategy the user doesn't own", async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "XYZ",
        symbolType: "equity",
        buyCondition: "1 now +",
        sellCondition: "2 now -",
        buyQuantity: 1,
        sellQuantity: 1,
        buyUnit: "shares",
        sellUnit: "shares",
        duration: 1000 * 60 * 60 * 24 * 30,
        accountId: user1.accountId,
    };
    const strategyId = (await api.post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`))
        .text;
    await api.post("/market/offer")
        .send({ strategyId, description: "Best strategy", price: 1.25 })
        .set("Authorization", `Bearer ${user1.token}`);

    const user2 = {
        firstName: "Test-market-withdraw2",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };
    user2.token = (await api.post("/signup?test=1").send(user2)).text;

    const res = await api.post("/market/withdraw")
        .send({ strategyId })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.status).toBe(400);

    const list = await api.post("/market/list")
        .send({ filter: [{ field: "strategyId", op: "=", value: strategyId }] })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(list.status).toBe(200);
    expect(list.body.length).toBe(1);
});
