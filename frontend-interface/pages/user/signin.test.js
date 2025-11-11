const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-signin",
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

it("signs in and returns a token", async () => {
    const res = await api
        .post(`/signin/${user1.email}`)
        .send({ password: user1.password });
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(res.text.length).toBe(64);
});

it("does not sign in invalid email", async () => {
    const res = await api
        .post(`/signin/false-${user1.email}`)
        .send({ password: user1.password });
    expect(res.status).toBe(401);
});

it("does not sign in invalid password", async () => {
    const res = await api
        .post(`/signin/${user1.email}`)
        .send({ password: user1.password + "wrong" });
    expect(res.status).toBe(401);
});

it("does not sign in with a blank password", async () => {
    const res = await api
        .post(`/signin/${user1.email}`)
        .send({ password: "" });
    expect(res.status).toBe(401);
});

it("does not sign in without a password", async () => {
    const res = await api
        .post(`/signin/${user1.email}`)
        .send({});
    expect(res.status).toBe(401);
});

it("does not sign in without a request body", async () => {
    const res = await api
        .post(`/signin/${user1.email}`);
    expect(res.status).toBe(401);
});

it("refreshes a token", async () => {
    const res = await api
        .get(`/signin/token/${user1.email}`)
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(res.text).toBe(user1.token);
});

it("does not refresh when token is missing", async () => {
    const res = await api
        .get(`/signin/token/${user1.email}`);
    expect(res.status).toBe(401)
});

it("rate limits too many failed signin attempts", async () => {
    for (let i = 0; i < 50; i++) {
        await api
            .post(`/signin/${user1.email}`)
            .send({ password: user1.password + "wrong" });
    }
    const res = await api
        .post(`/signin/${user1.email}`)
        .send({ password: user1.password });
    expect(res.status).toBe(429);
});
