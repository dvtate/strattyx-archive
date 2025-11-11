const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-market-offer1",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};
const user2 = {
    firstName: "Test-market-offer2",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};

beforeAll(async () => {
    user1.token = (await api.post("/signup?test=1").send(user1)).text;
    user1.accountId = await getPaperAccountId(user1.token);
    user2.token = (await api.post("/signup?test=1").send(user2)).text;
});
afterAll(() => api.delete("/user/test").set("Authorization", `Bearer ${user1.token}`));

const getPaperAccountId = async (token) => {
    const getAccounts = await api.get("/user/accounts").set("Authorization", `Bearer ${token}`);
    return getAccounts.body.find(acct => acct.firm === "paper").accountId;
}

it("offers a strategy", async () => {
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
    const strategyId = (await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`))
        .text;

    const res = await api.post("/market/offer")
        .send({ strategyId, description: "Best strategy", price: 1.25 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.text).toBe("success");
    expect(res.status).toBe(200);

    const list = await api.post("/market/list")
        .send({ filter: [{ field: "strategyId", op: "=", value: strategyId }] })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(list.status).toBe(200);
    expect(list.body.length).toBe(1);
});

it("does not offer a strategy twice", async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "DEF",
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
    strategy1.strategyId = (await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`))
        .text;

    const res1 = await api.post("/market/offer")
        .send({ strategyId: strategy1.strategyId, description: "Best strategy", price: 1.25 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res1.status).toBe(200);

    const res2 = await api.post("/market/offer")
        .send({ strategyId: strategy1.strategyId, description: "Best strategy", price: 1.25 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res2.status).toBe(400);

    const res3 = await api.post("/market/offer")
        .send({ strategyId: strategy1.strategyId, description: "Best strategy 2", price: 2.25 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res3.status).toBe(400);
});

it("does not offer a strategy with wrong parameters", async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "DEF",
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
    strategy1.strategyId = (await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`))
        .text;

    let res = await api.post("/market/offer")
        .send({ description: "Best strategy", price: 1.25 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    res = await api.post("/market/offer")
        .send({ strategyId: strategy1.strategyId, price: 1.25 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    res = await api.post("/market/offer")
        .send({ strategyId: strategy1.strategyId, description: "Best strategy 2" })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    res = await api.post("/market/offer")
        .send({ strategyId: 48383955435, description: "Best strategy 2", price: 10 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    res = await api.post("/market/offer")
        .send({ strategyId: strategy1.strategyId, description: "Best strategy 2", price: 0 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    res = await api.post("/market/offer")
        .send({ strategyId: strategy1.strategyId, description: "Best strategy 2", price: "ten" })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    res = await api.post("/market/offer")
        .send({ strategyId: strategy1.strategyId, description: "Best strategy 2", price: -1 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    res = await api.post("/market/offer")
        .send({ strategyId: strategy1.strategyId, description: "Best strategy 2", price: "Inf" })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);
});

it("does not offer a strategy by other user", async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "OOO",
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
    strategy1.strategyId = (await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`))
        .text;

    const res = await api.post("/market/offer")
        .send({ strategyId: strategy1.strategyId, description: "Best strategy", price: 1.25 })
        .set("Authorization", `Bearer ${user2.token}`);
    expect(res.status).toBe(400);
});
