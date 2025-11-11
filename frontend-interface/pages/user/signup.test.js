const api = require('supertest')(require("../.."));

it("Signs up user", async () => {
    const user1 = {
        firstName: "Test-signup1",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };

    const res = await api
        .post("/signup")
        .send(user1);
    expect(res.status).toBe(200);
    expect(res.text).toBe("success");

    const token = (await api.post("/signin").send(user1)).text;
    await api.delete("/user/test").set("Authorization", `Bearer ${token}`);
});

it("Does not sign up invalid email", async () => {
    const user1 = {
        firstName: "Test-signup2",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test",
        surveyResults: "nothing",
    };

    const res = await api
        .post("/signup")
        .send(user1);
    expect(res.status).toBe(400);
});

it("Does not sign up missing username", async () => {
    const user1 = {
        firstName: "Test-signup3",
        lastName: "Test",
        username: "",
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };

    const res = await api
        .post("/signup")
        .send(user1);
    expect(res.status).toBe(400);
});

it("Does not sign up missing first name", async () => {
    const user1 = {
        firstName: "",
        lastName: "Test-signup4",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };

    const res = await api
        .post("/signup")
        .send(user1);
    expect(res.status).toBe(400);
});

it("Does not sign up missing last name", async () => {
    const user1 = {
        firstName: "Test-signup5",
        lastName: "",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };

    const res = await api
        .post("/signup")
        .send(user1);
    expect(res.status).toBe(400);
});

it("Does not sign up duplicate username", async () => {
    const username = "test" + Date.now().toString() + "-" + Math.random().toString()
    const user1 = {
        firstName: "Test-signup6",
        lastName: "Test",
        username,
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };
    const user2 = {
        firstName: "Test-signup7",
        lastName: "Test",
        username,
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };

    const res1 = await api
        .post("/signup?test=1")
        .send(user1);
    expect(res1.status).toBe(200);
    const res2 = await api
        .post("/signup")
        .send(user2);
    expect(res2.status).toBe(400);

    await api.delete("/user/test").set("Authorization", `Bearer ${res1.text}`);
});

it("Does not sign up username too long", async () => {
    const user1 = {
        firstName: "Test-signup3",
        lastName: "Test",
        username: "1234567890123456789012345678901234567890x",
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };

    const res = await api
        .post("/signup")
        .send(user1);
    expect(res.status).toBe(400);
});

it("Signs up duplicate email if not validated", async () => {
    const user1 = {
        firstName: "Test-signup7",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };

    const res1 = await api
        .post("/signup?test=1")
        .send(user1);
    expect(res1.status).toBe(200);
    const res2 = await api
        .post("/signup")
        .send(user1);
    expect(res2.status).toBe(200);

    await api.delete("/user/test").set("Authorization", `Bearer ${res1.text}`);
});
