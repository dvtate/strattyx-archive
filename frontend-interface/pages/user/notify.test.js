const api = require('supertest')(require("../.."));
const db = require('../../db');
const notify = require("./notify");

const user1 = {
    firstName: "Test-notify",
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
    const getUser = await db.queryProm("SELECT userId FROM users WHERE email=?", [user1.email]);
    user1.userId = getUser[0].userId;
});
afterAll(async () => {
    await api.delete("/user/test")
        .set("Authorization", `Bearer ${user1.token}`)
});

it("sends a notification (api call)", async () => {
    const res = await api
        .post("/user/notify")
        .send({ userId: user1.userId, title: "Test", message: "This is just a test." });
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(res.text.length).toBeGreaterThan(0);
});

it("skips notifications to invalid users (api call)", async () => {
    const res = await api
        .post("/user/notify")
        .send({ userId: 100000000, title: "Test", message: "This is just a test." });
    expect(res.status).toBe(200);
    expect(res.text).toBeDefined();
    expect(res.text.length).toBeGreaterThan(0);
});

it("REQUIRES TOKEN: sends a push notification", async () => {
    const errors = await notify.sendPushNotif(
        8270136027138187,
        "Strategy Triggered",
        `Strategy "China Giants" has triggered a BUY order for 20 BABA stocks.`,
        {
            click_action: "STRATEGY_TRIGGERED",
            strategy_id: "823748395693245",
        });
    expect(errors).toBeDefined();
    expect(errors.length).toBe(0);
});

it("sends an email notification", async () => {
    const error = await notify.sendEmailNotif(
        user1,
        "Strategy Triggered",
        `Strategy "China Giants" has triggered a BUY order for 20 BABA stocks.`
    );
    expect(error).not.toBeDefined();
});

// it("sends a push notification (api call)", async () => {
//     const res = await api
//         .post("/user/notify")
//         .send({
//             userId: 8270136027138187,
//             title: "Strategy Triggered",
//             message: `Strategy "China Giants" has triggered a BUY order for 20 BABA stocks.`,
//             data: {
//                 click_action: "STRATEGY_TRIGGERED",
//                 strategy_id: "823748395693245",
//             }
//         });
//     expect(res.status).toBe(200);
//     expect(res.text).toBeDefined();
//     expect(res.text.length).toBeGreaterThan(0);
// });
