const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-brokers",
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

it("returns at least two brokers with one account at signup", async () => {
    const res = await api
        .get("/user/brokers")
        .set("Authorization", `Bearer ${user1.token}`)
    expect(res.status).toBe(200);
    expect(res.body).toBeDefined();
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0].brokerId).toBeDefined();
    expect(res.body[0].firm).toBeDefined();
    expect(res.body[0].accounts).toBeDefined();
    expect(res.body[0].accounts.length).toBeGreaterThanOrEqual(1);
    expect(res.body[0].accounts[0].accountId).toBeDefined();
    expect(res.body[0].accounts[0].brokerAccountId).toBeDefined();
    expect(res.body[1].brokerId).toBeDefined();
    expect(res.body[1].firm).toBeDefined();
    expect(res.body[1].accounts).toBeDefined();
    expect(res.body[1].accounts.length).toBeGreaterThanOrEqual(1);
    expect(res.body[1].accounts[0].accountId).toBeDefined();
    expect(res.body[1].accounts[0].brokerAccountId).toBeDefined();
});

it("rejects to list brokers without authorization", async () => {
    const res = await api
        .get("/user/brokers");
    expect(res.status).toBe(401);
});
