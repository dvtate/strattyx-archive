const api = require('supertest')(require("../../"));
const db = require("../../db");

it("requests password reset for existing user", async () => {
    const user = {
        firstName: "Test-password1",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.floor(Math.random() * 100000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token = await api
        .post("/signup?test=1")
        .send(user);

    const res = await api
        .get(`/user/password/${user.email}/reset`)
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(res.text.length).toBeGreaterThan(0);

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${token.text}`)
}, 15000);

it("accepts two requests of reset for the same user", async () => {
    const user = {
        firstName: "Test-password2",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.floor(Math.random() * 100000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token = await api
        .post("/signup?test=1")
        .send(user);

    const res = await api
        .get(`/user/password/${user.email}/reset`)
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(res.text.length).toBeGreaterThan(0);

    const res2 = await api
        .get(`/user/password/${user.email}/reset`)
    expect(res2.status).toBe(200);
    expect(res2.text).toBeDefined();
    expect(res2.text.length).toBeGreaterThan(0);

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${token.text}`)
}, 10000);

it("returns invalid code message for wrong reset code", async () => {
    const user = {
        firstName: "Test-password3",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.floor(Math.random() * 100000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token = await api
        .post("/signup?test=1")
        .send(user);

    await api.get(`/user/password/${user.email}/reset`)

    const res = await api
        .get(`/user/password/${user.email}/check?code=012345`)
    expect(res.status).toBe(200);
    expect(res.text).toBe("Invalid reset code");

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${token.text}`)
}, 10000);

it("returns valid code message for correct reset code", async () => {
    const user = {
        firstName: "Test-password4",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.floor(Math.random() * 100000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token = await api
        .post("/signup?test=1")
        .send(user);

    await api.get(`/user/password/${user.email}/reset`)

    const getCode = await db.queryProm(`SELECT passwordResetCode FROM users WHERE email=?`, [user.email]);
    const code = getCode[0].passwordResetCode;
    expect(code).toBeGreaterThan(99999);

    const res = await api
        .get(`/user/password/${user.email}/check?code=${code}`)
    expect(res.status).toBe(200);
    expect(res.text).toBe("Code valid");

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${token.text}`)
}, 15000);

it("changes password with a valid reset code (with email)", async () => {
    const user = {
        firstName: "Test-password5",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.floor(Math.random() * 150000).toString() + "@test.com",
        surveyResults: "nothing",
    };
    const newPassword = Math.random().toString() + "new";

    await api.post("/signup").send(user);

    await api.get(`/user/password/${user.email}/reset`);

    const getCode = await db.queryProm(`SELECT passwordResetCode FROM users WHERE email=?`, [user.email]);
    const code = getCode[0].passwordResetCode;
    expect(code).toBeGreaterThan(99999);

    const res = await api
        .post(`/user/password/${user.email}/change`)
        .send({ code, newPassword })
    expect(res.status).toBe(200);
    expect(res.text).toBe("Password changed.");

    const res1 = await api
        .post(`/signin/${user.email}`)
        .send({ password: newPassword });
    expect(res1.status).toBe(200);
    expect(res1.text.length).toBe(64);

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${res1.text}`)
}, 30000);

it("does not change a password for an expired code", async () => {
    const user = {
        firstName: "Test-password6",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.floor(Math.random() * 100000).toString() + "@test.com",
        surveyResults: "nothing",
    };
    const newPassword = Math.random().toString() + "new";

    const token = await api.post("/signup?test=1").send(user);

    await api.get(`/user/password/${user.email}/reset`);

    const getCode = await db.queryProm(`SELECT passwordResetCode FROM users WHERE email=?`, [user.email]);
    const code = getCode[0].passwordResetCode;
    expect(code).toBeGreaterThan(99999);

    const updateExp = await db.queryProm(`UPDATE users SET passwordResetExpiration=NOW()-interval 1 minute WHERE email=?`, [user.email]);
    expect(updateExp.affectedRows).toBe(1);

    const res = await api
        .post(`/user/password/${user.email}/change`)
        .send({ code, newPassword })
    expect(res.status).toBe(400);
    expect(res.text).toBe("Password reset code expired");

    let res1 = await api
        .post(`/signin/${user.email}`)
        .send({ password: newPassword });
    expect(res1.status).toBe(401);

    res1 = await api
        .post(`/signin/${user.email}`)
        .send({ password: user.password });
    expect(res1.status).toBe(200);
    expect(res1.text.length).toBe(64);

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${token.text}`)
}, 10000);

it("does not reset password for invalid request", async () => {
    const res = await api
        .get(`/user/password/invalidemail@error.com/reset`)
    expect(res.status).toBe(400);
}, 15000);

it("does not reset password for invalid request", async () => {
    const res = await api
        .get(`/user/password/none/reset`)
    expect(res.status).toBe(400);
}, 15000);

it("changes password with a valid reset code (with token)", async () => {
    const user = {
        firstName: "Test-password6",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.floor(Math.random() * 150000).toString() + "@test.com",
        surveyResults: "nothing",
    };
    const newPassword = Math.random().toString() + "new";

    const token = (await api.post("/signup?test=1").send(user)).text;

    await api.get(`/user/password/${user.email}/reset`);

    const getCode = await db.queryProm(`SELECT passwordResetCode FROM users WHERE email=?`, [user.email]);
    const code = getCode[0].passwordResetCode;
    expect(code).toBeGreaterThan(99999);

    const res = await api
        .post(`/user/password/none/change`)
        .set("Authorization", `Bearer ${token}`)
        .send({ code, newPassword })
    expect(res.status).toBe(200);
    expect(res.text).toBe("Password changed.");

    const res1 = await api
        .post(`/signin/${user.email}`)
        .send({ password: newPassword });
    expect(res1.status).toBe(200);
    expect(res1.text.length).toBe(64);

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${res1.text}`)
}, 30000);

it("returns error when checking with invalid request", async () => {
    const user = {
        firstName: "Test-password7",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.floor(Math.random() * 100000).toString() + "@test.com",
        surveyResults: "nothing",
    };

    const token = await api.post("/signup?test=1").send(user);

    await api.get(`/user/password/${user.email}/reset`)

    const res = await api
        .get(`/user/password/${user.email}/check`)
    expect(res.status).toBe(400);

    await api.delete("/user/test")
        .set("Authorization", `Bearer ${token.text}`)
}, 10000);

it("returns error for checking invalid email", async () => {
    const res = await api
        .get(`/user/password/invalidemail@error.com/check?code=111111`)
    expect(res.status).toBe(400);
}, 10000);
