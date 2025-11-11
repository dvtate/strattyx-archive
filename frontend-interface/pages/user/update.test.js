const api = require('supertest')(require("../.."));
const db = require("../../db");

it("updates user", async () => {
    const user1 = {
        firstName: "Test-update1",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
        password: Math.ceil(Math.random() * 10000).toString(),
        email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token = (await api.post("/signup?test=1").send(user1)).text;

    Object.assign(user1, {
        firstName: "Test-update1-new",
        lastName: "Test-new",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
    })

    const ret = await api
        .put("/user")
        .send(user1)
        .set("Authorization", `Bearer ${token}`);
    expect(ret.status).toBe(200);
    expect(ret.text).toBe("Profile updated.");

    const getUser = await db.queryProm("SELECT * FROM users WHERE email=?", [user1.email]);
    const dbUser = getUser[0];
    expect(dbUser).toBeDefined();
    expect(dbUser.firstName).toBe(user1.firstName);
    expect(dbUser.lastName).toBe(user1.lastName);
    expect(dbUser.username).toBe(user1.username);

    await api.delete("/user/test").set("Authorization", `Bearer ${token}`);
}, 10000);

it("updates user without changing anything", async () => {
    const user1 = {
        firstName: "Test-update2",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
        password: Math.ceil(Math.random() * 10000).toString(),
        email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token = (await api.post("/signup?test=1").send(user1)).text;

    const ret = await api
        .put("/user")
        .send(user1)
        .set("Authorization", `Bearer ${token}`);
    expect(ret.status).toBe(200);
    expect(ret.text).toBe("Profile updated.");

    const getUser = await db.queryProm("SELECT * FROM users WHERE email=?", [user1.email]);
    const dbUser = getUser[0];
    expect(dbUser).toBeDefined();
    expect(dbUser.firstName).toBe(user1.firstName);
    expect(dbUser.lastName).toBe(user1.lastName);
    expect(dbUser.username).toBe(user1.username);

    await api.delete("/user/test").set("Authorization", `Bearer ${token}`);
}, 10000);

it("doesn't update to duplicate username", async () => {
    const user1 = {
        firstName: "Test-update3",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
        password: Math.ceil(Math.random() * 10000).toString(),
        email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token = (await api.post("/signup?test=1").send(user1)).text;

    const user2 = {
        firstName: "Test-update3-new",
        lastName: "Test-new",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "-new",
        password: Math.ceil(Math.random() * 10000).toString(),
        email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token2 = (await api.post("/signup?test=1").send(user2)).text;
    delete user2.email;
    delete user2.surveyResults;

    const ret = await api
        .put("/user")
        .send(user2)
        .set("Authorization", `Bearer ${token}`);
    expect(ret.status).toBe(400);

    const getUser = await db.queryProm("SELECT * FROM users WHERE email=?", [user1.email]);
    const dbUser = getUser[0];
    expect(dbUser).toBeDefined();
    expect(dbUser.firstName).toBe(user1.firstName);
    expect(dbUser.lastName).toBe(user1.lastName);
    expect(dbUser.username).toBe(user1.username);

    await api.delete("/user/test").set("Authorization", `Bearer ${token}`);
    await api.delete("/user/test").set("Authorization", `Bearer ${token2}`);
}, 10000);

it("doesn't update when username is too long", async () => {
    const user1 = {
        firstName: "Test-update4",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
        password: Math.ceil(Math.random() * 10000).toString(),
        email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token = (await api.post("/signup?test=1").send(user1)).text;

    user1.username = "1234567890123456789012345678901234567890x";

    const ret = await api
        .put("/user")
        .send(user1)
        .set("Authorization", `Bearer ${token}`);
    expect(ret.status).toBe(400);

    await api.delete("/user/test").set("Authorization", `Bearer ${token}`);
}, 10000);
