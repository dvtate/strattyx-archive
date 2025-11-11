const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-broker-positions",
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

it("gets Paper Broker positions", async () => {
    const getPositions = await api.get(`/broker/paper/${user1.accounts.paper}/positions`)
        .set("Authorization", user1.authorization);
    expect(getPositions.status).toBe(200);
    expect(getPositions.body.positions).toBeDefined();
    expect(getPositions.body.positions.length).toBeGreaterThanOrEqual(0);
});

it("MARKET HOURS: returns information about positions (paper broker)", async () => {
    await api.post(`/broker/paper/${user1.accounts.paper}/trade`)
        .send({ symbol: "MSFT", quantity: 1, direction: "buy" })
        .set("Authorization", user1.authorization);

    const getPositions = await api.get(`/broker/paper/${user1.accounts.paper}/positions`)
        .set("Authorization", user1.authorization);
    expect(getPositions.status).toBe(200);
    expect(getPositions.body.positions).toBeDefined();
    expect(getPositions.body.positions.length).toBeGreaterThanOrEqual(1);
    expect(getPositions.body.positions[0].symbol).toBeTruthy();
    expect(getPositions.body.positions[0].quantity).toBeGreaterThan(0);
    expect(getPositions.body.positions[0].price).toBeGreaterThan(0);
});

it("returns information about positions (cryptosim)", async () => {
    await api.post(`/broker/cryptosim/${user1.accounts.cryptosim}/trade`)
        .send({ symbol: "bitcoin", quantity: 0.1, direction: "buy" })
        .set("Authorization", user1.authorization);

    const getPositions = await api.get(`/broker/cryptosim/${user1.accounts.cryptosim}/positions`)
        .set("Authorization", user1.authorization);
    expect(getPositions.status).toBe(200);
    expect(getPositions.body.positions).toBeDefined();
    expect(getPositions.body.positions.length).toBeGreaterThanOrEqual(1);
    expect(getPositions.body.positions[0].symbol).toBeTruthy();
    expect(getPositions.body.positions[0].quantity).toBeGreaterThan(0);
    expect(getPositions.body.positions[0].price).toBeGreaterThan(0);
});

it("returns error for invalid account", async () => {
    const getPositions = await api.get(`/broker/paper/12121212/positions`)
        .set("Authorization", user1.authorization);
    expect(getPositions.status).toBe(400);
    expect(getPositions.text).toBeTruthy();
});
