const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-signout",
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
    const res = await api.post("/signin").send(user1);
    await api.delete("/user/test")
        .set("Authorization", `Bearer ${res.text}`)
});

it("signs out", async () => {
    const getToken = await api
        .post(`/signin/${user1.email}`)
        .send({ password: user1.password });
    expect(getToken.status).toBe(200);
    user1.token = getToken.text;

    const res = await api
        .post(`/user/signout`)
        .send({ deviceUuid: "faf33657-6f44-43b1-8ede-81897e366023" })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
});

it("signs out without UUID", async () => {
    const getToken = await api
        .post(`/signin/${user1.email}`)
        .send({ password: user1.password });
    expect(getToken.status).toBe(200);
    user1.token = getToken.text;

    const res = await api
        .post(`/user/signout`)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
});
