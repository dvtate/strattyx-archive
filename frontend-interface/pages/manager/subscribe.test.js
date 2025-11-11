const api = require('supertest')(require("../.."));
const db = require("../../db");
const crypto = require("crypto");

const manager1 = {
    managerId: Math.ceil(Math.random() * Number.MAX_SAFE_INTEGER),
    managerUserId: 0,
    thirdPartyCode: crypto.randomBytes(4).toString("hex"),
    managerName: "Test manager 1",
};

beforeAll(() => {
    return db.queryProm('INSERT INTO managers (managerId, managerUserId, thirdPartyCode, managerName, createdDate) VALUES (?, ?, ?, ?, NOW())',
        [manager1.managerId, manager1.managerUserId, manager1.thirdPartyCode, manager1.managerName]);
});

afterAll(() => {
    return db.queryProm('DELETE FROM managers WHERE managerId=?', [manager1.managerId]);
})

it("subscribes to a manager", async () => {
    const user1 = {
        firstName: "Test-subscribe1",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString(),
        password: Math.ceil(Math.random() * 10000).toString(),
        email: Date.now().toString() + "-" + Math.ceil(Math.random() * 10000).toString() + "@test.com",
        surveyResults: "nothing",
    };
    const token = (await api.post("/signup?test=1").send(user1)).text;

    const result = await api.post(`/manager/subscribe/${manager1.thirdPartyCode}`).set("Authorization", `Bearer ${token}`);
    expect(result.status).toBe(200);
    expect(result.body).toBeDefined();

    const getUser = await db.queryProm("SELECT * FROM users WHERE email=?", [user1.email]);
    const dbUser = getUser[0];
    expect(dbUser.managerId).toBe(manager1.managerId);
    expect(dbUser.managerApproved).toBeFalsy();

    await api.delete("/user/test").set("Authorization", `Bearer ${token}`);
}, 10000);
