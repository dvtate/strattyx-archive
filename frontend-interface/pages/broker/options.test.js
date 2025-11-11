const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-broker-options",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};

beforeAll(async () => {
    user1.authorization = "Bearer " + (await api.post("/signup?test=1").send(user1)).text;
    user1.accounts = await getSimAccounts(user1.authorization)
});
afterAll(() => api.delete("/user/test").set("Authorization", user1.authorization));

const getSimAccounts = async (authorization) => {
    const getAccounts = await api.get("/user/accounts").set("Authorization", authorization);
    return {
        paper: getAccounts.body.find(a => a.firm === "paper").accountId,
        cryptosim: getAccounts.body.find(a => a.firm === "cryptosim").accountId,
    }
}

it("tries to get options from a broker that doesn't support it", async () => {
    const getOptions = await api.get(`/broker/cryptosim/${user1.accounts.cryptosim}/options`)
        .set("Authorization", user1.authorization);
    expect(getOptions.status).toBe(400);
    expect(getOptions.body.errorMessage).toBeTruthy();
});

it("get options from Paper Broker", async () => {
    const getOptions = await api.get(`/broker/paper/${user1.accounts.cryptosim}/options`)
        .set("Authorization", user1.authorization);
    expect(getOptions.status).toBe(200);
    expect(getOptions.body.positions).toBeDefined();
    expect(getOptions.body.positions.length).toBeGreaterThanOrEqual(0);
});

it("returns error for invalid account", async () => {
    const getOptions = await api.get(`/broker/robinhood/8473739/options`)
        .set("Authorization", user1.authorization);
    expect(getOptions.status).toBe(400);
    expect(getOptions.text).toBeTruthy();
});
