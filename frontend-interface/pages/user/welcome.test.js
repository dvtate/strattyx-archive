const api = require('supertest')(require("../.."));
const db = require("../../db");

it("sends welcome message", async () => {
    const user1 = {
        firstName: "Test-welcome1",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
        password: Math.ceil(Math.random() * 10000).toString(),
        email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
        surveyResults: "nothing",
    };
    const signup = await api.post("/signup").send(user1);
    expect(signup.status).toBe(200);

    const ret = await api
        .post("/user/welcome")
        .send({ email: user1.email });
    expect(ret.status).toBe(200);
    expect(ret.body.errorMessage).not.toBeDefined();
    expect(ret.body.message).toBe("Verification message sent");
});

it("warns of invalid user", async () => {
    const ret = await api
        .post("/user/welcome")
        .send({ email: "idonotexist@veryunlikelydomain.zoom" });
    expect(ret.status).toBe(200);
    expect(ret.body.errorMessage).not.toBeDefined();
    expect(ret.body.message).toBe("Email address not found");
});

it("confirms email already validated", async () => {
    const user1 = {
        firstName: "Test-welcome2",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
        password: Math.ceil(Math.random() * 10000).toString(),
        email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
        surveyResults: "nothing",
    };
    const signup = await api.post("/signup").send(user1);
    expect(signup.status).toBe(200);

    const getCode = await db.queryProm(`SELECT emailValidationCode FROM users WHERE email=?`,
        [user1.email]);
    const code = getCode[0].emailValidationCode;

    const res = await api
        .get(`/user/validate?email=${user1.email}&code=${code}`);
    expect(res.text).toBe("Found. Redirecting to /static/email_verified.html");

    const ret = await api
        .post("/user/welcome")
        .send({ email: user1.email });
    expect(ret.status).toBe(200);
    expect(ret.body.errorMessage).not.toBeDefined();
    expect(ret.body.message).toBe("Email address already validated, you're good to go!");
});

it("rejects invalid request", async () => {
    const ret = await api
        .post("/user/welcome")
        .send({ name: "test" });
    expect(ret.status).toBe(400);
    expect(ret.body.errorMessage).toBeDefined();
});
