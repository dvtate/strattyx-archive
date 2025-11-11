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

it("deletes Paper Broker", async () => {
    const del = await api.delete("/broker/paper")
        .set("Authorization", user1.authorization);
    expect(del.status).toBe(200);

    const check = await api.get("/broker/paper")
        .set("Authorization", user1.authorization);
    expect(check.status).toBe(400);
});

it("deletes Cryptosim broker", async () => {
    const del = await api.delete("/broker/cryptosim")
        .set("Authorization", user1.authorization);
    expect(del.status).toBe(200);

    const check = await api.get("/broker/cryptosim")
        .set("Authorization", user1.authorization);
    expect(check.status).toBe(400);
});
