const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-strategy-stop",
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
});
afterAll(() => api.delete("/user/test").set("Authorization", `Bearer ${user1.token}`));

const getPaperAccountId = async (token) => {
    const getAccounts = await api.get("/user/accounts").set("Authorization", `Bearer ${token}`);
    return getAccounts.body.find(acct => acct.firm === "paper").accountId;
}

it("stops a strategy", async () => {
    const res = await api.post(`/strategy/stop/${strategy1.strategyId}`)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.text).toBe("ok");
    expect(res.status).toBe(200);
});

it("doesn't stop an invalid strategy", async () => {
    const res = await api.post(`/strategy/stop/123454321`)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);
});
