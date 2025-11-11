const { deleteUser } = require("./delete");
const api = require('supertest')(require("../.."));
const db = require("../../db");

const user1 = {
    firstName: "Test-delete",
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

it("deletes a user", async () => {
    const getUser = await db.queryProm("SELECT userId FROM users WHERE email=?", [user1.email]);
    const userId = getUser[0].userId;

    const rows = await deleteUser(userId);
    expect(rows).toBeGreaterThanOrEqual(6); // user, token, 2 brokers, 2 accounts
});
