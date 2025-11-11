const api = require('supertest')(require("../.."));

const user1 = {
    firstName: "Test-terminateAccount",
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

it('prevents deleted user from logging in', async () => {
    const res = await api
        .delete(`/user`)
        .set("Authorization", `Bearer ${user1.token}`)
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(res.text.length).toBeGreaterThan(0);

    const res1 = await api
        .post(`/signin/${user1.email}`)
        .send(user1);
    expect(res1.status).toBe(401);
}, 10000);
