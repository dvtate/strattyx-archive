const api = require('supertest')(require("../.."));
const db = require('../../db');

it('opts-out of emails', async () => {
    const user1 = {
        firstName: "Test-stop_emails1",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };
    user1.token = (await api.post("/signup?test=1").send(user1)).text;

    const check1 = await db.queryProm("SELECT noEmailNotifs FROM users WHERE email=?", [user1.email]);
    expect(check1.length).toBe(1);
    expect(check1[0].noEmailNotifs).toBe(0);

    const res = await api
        .get(`/user/stop-emails?email=${user1.email}`)
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(res.text.length).toBeGreaterThan(0);

    const check2 = await db.queryProm("SELECT noEmailNotifs FROM users WHERE email=?", [user1.email]);
    expect(check2.length).toBe(1);
    expect(check2[0].noEmailNotifs).toBe(1);

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${user1.token}`)
}, 15000);

it('opts-out of emails twice', async () => {
    const user1 = {
        firstName: "Test-stop_emails2",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };
    user1.token = (await api.post("/signup?test=1").send(user1)).text;

    await api
        .get(`/user/stop-emails?email=${user1.email}`)
    const res = await api
        .get(`/user/stop-emails?email=${user1.email}`)
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(res.text.length).toBeGreaterThan(0);

    const check = await db.queryProm("SELECT noEmailNotifs FROM users WHERE email=?", [user1.email]);
    expect(check.length).toBe(1);
    expect(check[0].noEmailNotifs).toBe(1);

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${user1.token}`)
}, 15000);

it('returns error if invalid user', async () => {
    const res = await api
        .get(`/user/stop-emails?email=invalidemail@error.com`)
    expect(res.status).toBe(401);
}, 15000);
