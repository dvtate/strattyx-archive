const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-broker-transactions",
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

it("MARKET HOURS: lists transactions (paper broker)", async () => {
    const start = Date.now();
    const trade = await api.post(`/broker/paper/${user1.accounts.paper}/trade`)
        .send({ symbol: "GE", quantity: 1, direction: "buy" })
        .set("Authorization", user1.authorization);
    const { transactionId } = trade.body.transaction;

    const getTransactions = await api.get(`/broker/paper/${user1.accounts.paper}/transactions/${transactionId}`)
        .set("Authorization", user1.authorization);
    expect(getTransactions.status).toBe(200);
    expect(getTransactions.body.transaction).toBeDefined();
    expect(getTransactions.body.transaction.transactionId).toBe(transactionId);
    expect(getTransactions.body.transaction.symbol).toBe("GE");
    expect(getTransactions.body.transaction.quantity).toBe(1);
    expect(getTransactions.body.transaction.unitPrice).toBeGreaterThan(0);
    expect(getTransactions.body.transaction.totalAmount).toBeCloseTo(getTransactions.body.transaction.unitPrice);
    expect(getTransactions.body.transaction.direction).toBe("buy");
    expect(getTransactions.body.transaction.date).toBeTruthy();
    expect(new Date(getTransactions.body.transaction.date).getTime()).toBeGreaterThanOrEqual(start);
});

it("lists transactions (cryptosim)", async () => {
    const start = Date.now();
    const trade = await api.post(`/broker/cryptosim/${user1.accounts.cryptosim}/trade`)
        .send({ symbol: "bitcoin-gold", quantity: 0.05, direction: "buy" })
        .set("Authorization", user1.authorization);
    const { transactionId } = trade.body.transaction;

    const getTransactions = await api.get(`/broker/cryptosim/${user1.accounts.cryptosim}/transactions/${transactionId}`)
        .set("Authorization", user1.authorization);
    expect(getTransactions.status).toBe(200);
    expect(getTransactions.body.transaction).toBeDefined();
    expect(+getTransactions.body.transaction.transactionId).toBe(+transactionId);
    expect(getTransactions.body.transaction.symbol).toBe("bitcoin-gold");
    expect(getTransactions.body.transaction.quantity).toBe(0.05);
    expect(getTransactions.body.transaction.unitPrice).toBeGreaterThan(0);
    expect(getTransactions.body.transaction.totalAmount).toBeCloseTo(0.05 * getTransactions.body.transaction.unitPrice);
    expect(getTransactions.body.transaction.direction).toBe("buy");
    expect(getTransactions.body.transaction.date).toBeTruthy();
    expect(new Date(getTransactions.body.transaction.date).getTime()).toBeGreaterThanOrEqual(start);
});

it("returns error for invalid account", async () => {
    const getTransactions = await api.get(`/broker/robinhood/12121212/transactions/122344`)
        .set("Authorization", user1.authorization);
    expect(getTransactions.status).toBe(400);
    expect(getTransactions.text).toBeTruthy();
});
