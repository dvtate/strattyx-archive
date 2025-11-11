const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-accounts",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};

beforeAll(async () => {
    const res = await api
        .post("/signup?test=1")
        .send(user1);
    user1.token = res.text;
});
afterAll(async () => {
    await api.delete("/user/test")
        .set("Authorization", `Bearer ${user1.token}`)
});

it("returns at least two accounts (paper broker and cryptosim) at signup", async () => {
    const res = await api
        .get("/user/accounts")
        .set("Authorization", `Bearer ${user1.token}`)
    expect(res.status).toBe(200);
    expect(res.body).toBeDefined();
    expect(res.body.length).toBeGreaterThanOrEqual(2);
    expect(res.body[0].accountId).toBeDefined();
    expect(res.body[0].brokerId).toBeDefined();
    expect(res.body[0].brokerAccountId).toBeDefined();
    expect(res.body[0].brokerAccountId.length).toBeGreaterThan(0);
    expect(res.body[0].brokerAccountId.length).toBeLessThanOrEqual(5);
    expect(res.body[0].cashBalance).toBeGreaterThanOrEqual(0);
    expect(res.body[1].accountId).toBeDefined();
    expect(res.body[1].brokerId).toBeDefined();
    expect(res.body[1].brokerAccountId).toBeDefined();
    expect(res.body[1].brokerAccountId.length).toBeGreaterThan(0);
    expect(res.body[1].brokerAccountId.length).toBeLessThanOrEqual(5);
    expect(res.body[1].cashBalance).toBeGreaterThanOrEqual(0);
});

it("rejects to list accounts without authorization", async () => {
    const res = await api
        .get("/user/accounts");
    expect(res.status).toBe(401);
});

it("returns only the paper broker", async () => {
    const res = await api
        .get("/user/accounts/paper")
        .set("Authorization", `Bearer ${user1.token}`)
    expect(res.status).toBe(200);
    expect(res.body).toBeDefined();
    expect(res.body.length).toBe(1);
    const account = res.body[0];
    expect(account.accountId).toBeDefined();
    expect(account.brokerId).toBeDefined();
    expect(account.brokerAccountId).toBeDefined();
    expect(account.brokerAccountId.length).toBeGreaterThan(0);
    expect(account.brokerAccountId.length).toBeLessThanOrEqual(5);
    expect(account.cashBalance).toBeGreaterThanOrEqual(0);
});
