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
});
afterAll(() => api.delete("/user/test").set("Authorization", `Bearer ${user1.token}`));

const getPaperAccountId = async (token) => {
    const getAccounts = await api.get("/user/accounts").set("Authorization", `Bearer ${token}`);
    // console.log("body=", getAccounts.body);
    return getAccounts.body.find(acct => acct.firm === "paper").accountId;
}
const getCryptosimAccountId = async (token) => {
    const getAccounts = await api.get("/user/accounts").set("Authorization", `Bearer ${token}`);
    // console.log("body=", getAccounts.body);
    return getAccounts.body.find(acct => acct.firm === "cryptosim").accountId;
}

it("updates a strategy", async () => {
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
        accountId: await getPaperAccountId(user1.token),
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    const getStrategy = await api.post("/strategy/create").send(strategy1).set("Authorization", `Bearer ${user1.token}`);
    const strategyId = Number(getStrategy.text);

    const strategy2 = {
        description: "new description",
        symbol: "CDE",
        symbolType: "crypto",
        buyCondition: "now 5 +",
        sellCondition: "now 6 -",
        buyQuantity: 3,
        sellQuantity: 3,
        buyUnit: "dollars",
        sellUnit: "dollars",
        accountId: await getCryptosimAccountId(user1.token),
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    const res = await api.post(`/strategy/update/${strategyId}`)
        .send(strategy2)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();

    const getNew = await api.get(`/strategy/${strategyId}`)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(getNew.body.description).toBe(strategy2.description);
    expect(getNew.body.symbol.toLowerCase()).toBe(strategy2.symbol.toLowerCase());
    expect(getNew.body.symbolType).toBe(strategy2.symbolType);
    expect(getNew.body.buyCondition).toBe(strategy2.buyCondition);
    expect(getNew.body.sellCondition).toBe(strategy2.sellCondition);
    expect(getNew.body.buyQuantity).toBe(strategy2.buyQuantity);
    expect(getNew.body.sellQuantity).toBe(strategy2.sellQuantity);
    expect(getNew.body.buyUnit).toBe(strategy2.buyUnit);
    expect(getNew.body.sellUnit).toBe(strategy2.sellUnit);
    expect(getNew.body.accountId).toBe(strategy2.accountId);
});

it("doesn't update an invalid strategy", async () => {
    const strategy2 = {
        description: "new description",
        symbol: "CDE",
        symbolType: "crypto",
        buyCondition: "5 5 +",
        sellCondition: "6 6 -",
        buyQuantity: 3,
        sellQuantity: 3,
        buyUnit: "dollars",
        sellUnit: "dollars",
        accountId: await getCryptosimAccountId(user1.token),
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    const res = await api.post(`/strategy/update/1000000000`)
        .send(strategy2)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);
});

it("doesn't update a market strategy", async () => {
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
        accountId: await getPaperAccountId(user1.token),
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    const getStrategy = await api.post("/strategy/create").send(strategy1).set("Authorization", `Bearer ${user1.token}`);
    const strategyId = Number(getStrategy.text);

    const offer = await api
        .post("/market/offer")
        .send({ strategyId, description: "best strategy", price: 10 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(offer.status).toBe(200);

    const strategy2 = {
        description: "new description",
        symbol: "CDE",
        symbolType: "crypto",
        buyCondition: "5 5 +",
        sellCondition: "6 6 -",
        buyQuantity: 3,
        sellQuantity: 3,
        buyUnit: "dollars",
        sellUnit: "dollars",
        accountId: await getCryptosimAccountId(user1.token),
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    const res = await api.post(`/strategy/update/${strategyId}`)
        .send(strategy2)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);
    expect(res.text).toBeDefined();
});
