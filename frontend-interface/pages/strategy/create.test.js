const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-strategy-create",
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

it("creates a strategy", async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "ABC",
        symbolType: "equity",
        buyCondition: "1 1 +",
        sellCondition: "2 2 -",
        buyQuantity: 1,
        sellQuantity: 1,
        buyUnit: "shares",
        sellUnit: "shares",
        accountId: user1.accountId,
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    const res = await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(Number(res.text)).toBeGreaterThan(0);
});

it("creates a strategy with asymetric trading (non-entreprise)", async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "ABC",
        symbolType: "equity",
        buyCondition: "1 1 +",
        sellCondition: "2 2 -",
        buyQuantity: 1,
        sellQuantity: 2,
        buyUnit: "shares",
        sellUnit: "dollars",
        accountId: user1.accountId,
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    const res = await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(Number(res.text)).toBeGreaterThan(0);
});

it("rejects creation of a strategy without conditions", async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "ABC",
        symbolType: "equity",
        buyQuantity: 1,
        sellQuantity: 1,
        buyUnit: "shares",
        sellUnit: "shares",
        accountId: user1.accountId,
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    const res = await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);
});

it("rejects creation of a strategy without mandatory parameters", async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "ABC",
        symbolType: "equity",
        buyCondition: "1 1 +",
        sellCondition: "2 2 -",
        sellQuantity: 1,
        buyUnit: "shares",
        sellUnit: "shares",
        accountId: user1.accountId,
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    let res = await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    const strategy2 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "ABC",
        symbolType: "equity",
        buyCondition: "1 1 +",
        sellCondition: "2 2 -",
        buyQuantity: 1,
        buyUnit: "shares",
        sellUnit: "shares",
        accountId: user1.accountId,
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    res = await api
        .post("/strategy/create")
        .send(strategy2)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    const strategy3 = {
        description: "Buys when it's low, sells when it's high",
        symbolType: "equity",
        buyCondition: "1 1 +",
        sellCondition: "2 2 -",
        buyQuantity: 1,
        sellQuantity: 1,
        buyUnit: "shares",
        sellUnit: "shares",
        accountId: user1.accountId,
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    res = await api
        .post("/strategy/create")
        .send(strategy3)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    const strategy4 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "GOLD",
        symbolType: "precious_metals",
        buyCondition: "1 1 +",
        sellCondition: "2 2 -",
        buyQuantity: 1,
        sellQuantity: 1,
        buyUnit: "shares",
        sellUnit: "shares",
        accountId: user1.accountId,
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    res = await api
        .post("/strategy/create")
        .send(strategy4)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    const strategy5 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "bitcoin",
        symbolType: "crypto",
        buyCondition: "1 1 +",
        sellCondition: "2 2 -",
        buyQuantity: 1,
        sellQuantity: 1,
        buyUnit: "shares",
        sellUnit: "shares",
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    res = await api
        .post("/strategy/create")
        .send(strategy5)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);
});

it("rejects creation of a strategy with invalid account", async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "ABC",
        symbolType: "equity",
        buyCondition: "1 1 +",
        sellCondition: "2 2 -",
        buyQuantity: 1,
        sellQuantity: 2,
        buyUnit: "shares",
        sellUnit: "dollars",
        accountId: 10000,
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    const res = await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);
});

it("rejects creation of a strategy with invalid condition", async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "ABC",
        symbolType: "equity",
        buyCondition: "now now",
        buyQuantity: 1,
        sellQuantity: 2,
        buyUnit: "shares",
        sellUnit: "dollars",
        accountId: 10000,
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    const res = await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);
});

it("optimizes a condition", async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "ABC",
        symbolType: "equity",
        buyCondition: "1 2 + 3 +",
        buyQuantity: 1,
        sellQuantity: 2,
        accountId: user1.accountId,
        duration: 1000 * 60 * 60 * 24 * 30,
    };

    const createStrategy = await api.post("/strategy/create").send(strategy1).set("Authorization", `Bearer ${user1.token}`);
    expect(createStrategy.status).toBe(200);
    const strategyId = Number(createStrategy.text);
    const getStrategy = await api.get(`/strategy/${strategyId}`)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(getStrategy.status).toBe(200);
    expect(getStrategy.body).toBeDefined();
    expect(getStrategy.body.buyCondition).toBe("6");
});
