const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-strategy-get",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};

beforeAll(async () => {
    user1.token = (await api.post("/signup?test=1").send(user1)).text;
    if (!user1.token) throw "could not sign up";
});
afterAll(() => api.delete("/user/test").set("Authorization", `Bearer ${user1.token}`));

const getPaperAccountId = async (token) => {
    const getAccounts = await api.get("/user/accounts").set("Authorization", `Bearer ${token}`);
    return getAccounts.body.find(acct => acct.firm === "paper").accountId;
}

it("gets a strategy", async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high",
        symbol: "ABC",
        symbolType: "equity",
        buyCondition: "now 1 +",
        sellCondition: "now 2 -",
        buyQuantity: 1,
        sellQuantity: 1,
        buyUnit: "shares",
        sellUnit: "shares",
        accountId: await getPaperAccountId(user1.token),
        duration: 1000 * 60 * 60 * 24 * 30,
    };
    const getStrategy = await api.post("/strategy/create").send(strategy1).set("Authorization", `Bearer ${user1.token}`);
    const strategyId = Number(getStrategy.text);

    const getNew = await api.get(`/strategy/${strategyId}`)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(getNew.status).toBe(200);
    expect(getNew.body).toBeDefined();
    expect(getNew.body.description).toBe(strategy1.description);
    expect(getNew.body.symbol.toLowerCase()).toBe(strategy1.symbol.toLowerCase());
    expect(getNew.body.symbolType).toBe(strategy1.symbolType);
    expect(getNew.body.buyCondition).toBe(strategy1.buyCondition);
    expect(getNew.body.sellCondition).toBe(strategy1.sellCondition);
    expect(getNew.body.buyQuantity).toBe(strategy1.buyQuantity);
    expect(getNew.body.sellQuantity).toBe(strategy1.sellQuantity);
    expect(getNew.body.buyUnit).toBe(strategy1.buyUnit);
    expect(getNew.body.sellUnit).toBe(strategy1.sellUnit);
    expect(getNew.body.accountId).toBe(strategy1.accountId);
});
