const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-broker-store",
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

it("stores credentials", async () => {
    const res = await api.post(`/broker/paper`)
        .send({ auth: { test: 123, utf8: "áçßÇÊ💁👌🎍😍", obj: { level: [1, 2, 3] } } })
        .set("Authorization", user1.authorization);
    expect(res.status).toBe(200);
    expect(res.body.accounts).toBeDefined();
    expect(res.body.accounts.length).toBeGreaterThanOrEqual(1);
    expect(res.body.accounts[0].firm).toBe("paper");
});

it("returns error for unauthenticated", async () => {
    const res = await api.post(`/broker/paper`)
        .send({ auth: { user: "hello" } });
    expect(res.status).toBe(401);
    expect(res.body.accounts).toBe(undefined);
});
