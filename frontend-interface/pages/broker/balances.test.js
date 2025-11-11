const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-broker-balances",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};

beforeAll(async () => {
    user1.authorization = "Bearer " + (await api.post("/signup?test=1").send(user1)).text;
    user1.accounts = await getSimAccounts(user1.authorization)
});
afterAll(() => api.delete("/user/test").set("Authorization", user1.authorization));

const getSimAccounts = async (authorization) => {
    const getAccounts = await api.get("/user/accounts").set("Authorization", authorization);
    return {
        paper: getAccounts.body.find(a => a.firm === "paper").accountId,
        cryptosim: getAccounts.body.find(a => a.firm === "cryptosim").accountId,
    }
}

it("gets Paper Broker info", async () => {
    const accounts = await api.get(`/broker/paper/${user1.accounts.paper}`)
        .set("Authorization", user1.authorization);
    expect(accounts.status).toBe(200);
    expect(accounts.body.balance).toBeDefined();
    expect(accounts.body.balance.brokerAccountId).toBeTruthy();
    expect(accounts.body.balance.cashBalance).toBeGreaterThanOrEqual(0);
});

it("gets Cryptosim info", async () => {
    const accounts = await api.get(`/broker/cryptosim/${user1.accounts.cryptosim}`)
        .set("Authorization", user1.authorization);
    expect(accounts.status).toBe(200);
    expect(accounts.body.balance).toBeDefined();
    expect(accounts.body.balance.brokerAccountId).toBeTruthy();
    expect(accounts.body.balance.cashBalance).toBeGreaterThanOrEqual(0);
});

it("returns error for missing firm", async () => {
    const accounts = await api.get("/broker/robinhood/123456")
        .set("Authorization", user1.authorization);
    expect(accounts.status).toBe(400);
    expect(accounts.text).toBeTruthy();
});

it("returns error for invalid account", async () => {
    const accounts = await api.get("/broker/paper/12345")
        .set("Authorization", user1.authorization);
    expect(accounts.status).toBe(400);
    expect(accounts.text).toBeTruthy();
});

it("returns error for unauthenticated", async () => {
    const accounts = await api.get(`/broker/paper/${user1.accounts.paper}`)
    expect(accounts.status).toBe(401);
    expect(accounts.body.balance).toBe(undefined);
});
