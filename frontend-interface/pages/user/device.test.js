const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-device",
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

it("sets device token", async () => {
    const res = await api
        .post(`/user/device`)
        .send({
            deviceUuid: "77b226d4-ade4-424b-bff8-f920d79c335b",
            deviceToken: Math.random().toString()
        })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
});

it("sets new device token", async () => {
    const res1 = await api
        .post(`/user/device`)
        .send({
            deviceUuid: "5a72dd5b-d9f5-4e36-9f4b-a219b7d78bba",
            deviceToken: Math.random().toString()
        })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res1.status).toBe(200);
    expect(res1.text).toBeDefined();

    const res2 = await api
        .post(`/user/device`)
        .send({
            deviceUuid: "030713df-8349-4fb4-8b56-0ddfdf4d502c",
            deviceToken: Math.random().toString()
        })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res2.status).toBe(200);
    expect(res2.text).toBeDefined();
});

it("sets same device token", async () => {
    const deviceToken = Math.random().toString();
    const res1 = await api
        .post(`/user/device`)
        .send({
            deviceUuid: "cb3af374-0d17-4361-8913-4653ee0096e7",
            deviceToken
        })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res1.status).toBe(200);
    expect(res1.text).toBeDefined();

    const res2 = await api
        .post(`/user/device`)
        .send({
            deviceUuid: "cb3af374-0d17-4361-8913-4653ee0096e7",
            deviceToken
        })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res2.status).toBe(200);
    expect(res2.text).toBeDefined();
});
