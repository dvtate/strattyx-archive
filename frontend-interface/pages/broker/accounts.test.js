const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-broker-accounts",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};

beforeAll(async () => {
    user1.authorization = "Bearer " + (await api.post("/signup?test=1").send(user1)).text;
});
afterAll(() => api.delete("/user/test").set("Authorization", user1.authorization));

it("gets Paper Broker info", async () => {
    const accounts = await api.get("/broker/paper")
        .set("Authorization", user1.authorization);
    expect(accounts.status).toBe(200);
    expect(accounts.body.accounts).toBeDefined();
    expect(accounts.body.accounts.length).toBe(1);
    expect(accounts.body.accounts[0].brokerAccountId).toBeTruthy();
    expect(accounts.body.accounts[0].brokerAccountId.length).toBeLessThanOrEqual(5);
});

it("gets Cryptosim info", async () => {
    const accounts = await api.get("/broker/cryptosim")
        .set("Authorization", user1.authorization);
    expect(accounts.status).toBe(200);
    expect(accounts.body.accounts).toBeDefined();
    expect(accounts.body.accounts.length).toBe(1);
    expect(accounts.body.accounts[0].brokerAccountId).toBeTruthy();
    expect(accounts.body.accounts[0].brokerAccountId.length).toBeLessThanOrEqual(5);
});

it("returns error for missing firm", async () => {
    const accounts = await api.get("/broker/robinhood")
        .set("Authorization", user1.authorization);
    expect(accounts.status).toBe(400);
    expect(accounts.text).toBeDefined();
});

it("returns error for unknown firm", async () => {
    const accounts = await api.get("/broker/xxxxxxxxzzzz")
        .set("Authorization", user1.authorization);
    expect(accounts.status).toBe(400);
    expect(accounts.text).toBeDefined();
});

it("returns error for unauthenticated", async () => {
    const accounts = await api.get("/broker/paper")
    expect(accounts.status).toBe(401);
    expect(accounts.body.accounts).toBe(undefined);
});
