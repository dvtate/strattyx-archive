const api = require('supertest')(require("../../"));
const db = require("../../db");

it("returns invalid code message for wrong validation code", async () => {
    const user = {
        firstName: "Test-validate1",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.floor(Math.random() * 100000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token = await api
        .post("/signup")
        .send(user);

    const res = await api
        .get(`/user/validate?email=${user.email}&code=012345`);
    expect(res.status).toBe(200);
    expect(res.text).toBe("Invalid validation code");

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${token.text}`)
}, 10000);

it("returns valid code message for correct validation code using email", async () => {
    const user = {
        firstName: "Test-validate2",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.floor(Math.random() * 100000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token = await api
        .post("/signup")
        .send(user);

    const getCode = await db.queryProm(`SELECT emailValidationCode FROM users WHERE email=?`,
        [user.email]);
    const code = getCode[0].emailValidationCode;
    expect(code).toBeGreaterThan(99999);
    expect(code).toBeLessThan(1000000);

    const res = await api
        .get(`/user/validate?email=${user.email}&code=${code}`);
    expect(res.status).toBe(302);
    expect(res.text).toBe("Found. Redirecting to /static/email_verified.html");

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${token.text}`)
}, 10000);

it("returns valid code message for correct validation code using token", async () => {
    const user = {
        firstName: "Test-validate3",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.floor(Math.random() * 100000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token = await api
        .post("/signup?test=1")
        .send(user);

    const getCode = await db.queryProm(`SELECT emailValidationCode FROM users WHERE email=?`,
        [user.email]);
    const code = getCode[0].emailValidationCode;
    expect(code).toBeGreaterThan(99999);
    expect(code).toBeLessThan(1000000);

    const res = await api
        .get(`/user/validate?code=${code}`)
        .set("Authorization", `Bearer ${token.text}`)
    expect(res.status).toBe(302);
    expect(res.text).toBe("Found. Redirecting to /static/email_verified.html");

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${token.text}`)
}, 10000);
