const api = require('supertest')(require("../.."));
const db = require("../../db");
const crypto = require("crypto");

const managerUser1 = {
    firstName: "Test-subscriptions1",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
    password: Math.ceil(Math.random() * 10000).toString(),
    email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
    surveyResults: "nothing",
    token: undefined,
}
const manager1 = {
    managerId: Math.ceil(Math.random() * Number.MAX_SAFE_INTEGER),
    managerUserId: undefined,
    thirdPartyCode: crypto.randomBytes(4).toString("hex"),
    managerName: "Test manager 1",
};

beforeAll(async () => {
    managerUser1.token = (await api.post("/signup?test=1").send(managerUser1)).text;
    const [getUserId] = await db.queryProm('SELECT userId FROM authTokens WHERE authToken=?', managerUser1.token);
    manager1.managerUserId = getUserId.userId;
    return db.queryProm('INSERT INTO managers (managerId, managerUserId, thirdPartyCode, managerName, createdDate) VALUES (?, ?, ?, ?, NOW())',
        [manager1.managerId, manager1.managerUserId, manager1.thirdPartyCode, manager1.managerName]);
});

afterAll(async () => {
    await api.delete("/user/test").set("Authorization", `Bearer ${managerUser1.token}`);
    return db.queryProm('DELETE FROM managers WHERE managerId=?', [manager1.managerId]);
})

it("lists subscribers pending", async () => {
    const user1 = {
        firstName: "Test-subscribe1",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
        password: Math.ceil(Math.random() * 10000).toString(),
        email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
        surveyResults: "nothing",
    };
    const token = (await api.post("/signup?test=1").send(user1)).text;

    await api.post(`/manager/subscribe/${manager1.thirdPartyCode}`).set("Authorization", `Bearer ${token}`);
    await api.post(`/manager/approve/${user1.email}`).set("Authorization", `Bearer ${managerUser1.token}`);

    const result = await api.get(`/manager/token/${user1.email}`).set("Authorization", `Bearer ${managerUser1.token}`);
    expect(result.status).toBe(200);
    expect(result.text).toBeTruthy();
    expect(result.text.length).toBe(64);

    await api.delete("/user/test").set("Authorization", `Bearer ${token}`);
}, 10000);

it("reuses unexpired tokens", async () => {
    const user1 = {
        firstName: "Test-subscribe2",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
        password: Math.ceil(Math.random() * 10000).toString(),
        email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
        surveyResults: "nothing",
    };
    const token = (await api.post("/signup?test=1").send(user1)).text;

    await api.post(`/manager/subscribe/${manager1.thirdPartyCode}`).set("Authorization", `Bearer ${token}`);
    await api.post(`/manager/approve/${user1.email}`).set("Authorization", `Bearer ${managerUser1.token}`);

    let result = await api.get(`/manager/token/${user1.email}`).set("Authorization", `Bearer ${managerUser1.token}`);
    expect(result.status).toBe(200);
    const firstToken = result.text;

    result = await api.get(`/manager/token/${user1.email}`).set("Authorization", `Bearer ${managerUser1.token}`);
    expect(result.status).toBe(200);
    expect(result.text).toBe(firstToken);

    await api.delete("/user/test").set("Authorization", `Bearer ${token}`);
}, 10000);

it("does not return token for user that is not approved", async () => {
    const user1 = {
        firstName: "Test-subscribe3",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
        password: Math.ceil(Math.random() * 10000).toString(),
        email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
        surveyResults: "nothing",
    };
    const token = (await api.post("/signup?test=1").send(user1)).text;

    await api.post(`/manager/subscribe/${manager1.thirdPartyCode}`).set("Authorization", `Bearer ${token}`);

    const result = await api.get(`/manager/token/${user1.email}`).set("Authorization", `Bearer ${managerUser1.token}`);
    expect(result.status).toBe(404);

    await api.delete("/user/test").set("Authorization", `Bearer ${token}`);
}, 10000);

it("does not return token for user that is not subscribed", async () => {
    const user1 = {
        firstName: "Test-subscribe4",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
        password: Math.ceil(Math.random() * 10000).toString(),
        email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
        surveyResults: "nothing",
    };
    const token = (await api.post("/signup?test=1").send(user1)).text;

    const result = await api.get(`/manager/token/${user1.email}`).set("Authorization", `Bearer ${managerUser1.token}`);
    expect(result.status).toBe(404);

    await api.delete("/user/test").set("Authorization", `Bearer ${token}`);
}, 10000);
