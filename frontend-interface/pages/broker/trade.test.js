const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-broker-trade",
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
    expect(getAccounts.body).toBeDefined();
    return {
        paper: getAccounts.body.find(a => a.firm === "paper").accountId,
        cryptosim: getAccounts.body.find(a => a.firm === "cryptosim").accountId,
    }
}

it("MARKET HOURS: buys (paper broker)", async () => {
    const trade = await api.post(`/broker/paper/${user1.accounts.paper}/trade`)
        .send({ symbol: "F", quantity: 1, direction: "buy" })
        .set("Authorization", user1.authorization);
    expect(trade.status).toBe(200);
    expect(trade.body.transaction).toBeDefined();
    expect(trade.body.transaction.transactionId).toBeTruthy();
});

it("buys (cryptosim)", async () => {
    const trade = await api.post(`/broker/cryptosim/${user1.accounts.cryptosim}/trade`)
        .send({ symbol: "ethereum", quantity: 0.1, direction: "buy" })
        .set("Authorization", user1.authorization);
    expect(trade.status).toBe(200);
    expect(trade.body.transaction).toBeDefined();
    expect(trade.body.transaction.transactionId).toBeTruthy();
});

it("returns error for invalid account", async () => {
    const trade = await api.post(`/broker/cryptosim/3242334/trade`)
        .send({ symbol: "ethereum", quantity: 0.1, direction: "buy" })
        .set("Authorization", user1.authorization);
    expect(trade.status).toBe(400);
    expect(trade.text).toBeTruthy();
});

it("returns error for invalid symbol", async () => {
    const trade = await api.post(`/broker/paper/${user1.accounts.paper}/trade`)
        .send({ symbol: "XYZ1XXA", quantity: 1, direction: "buy" })
        .set("Authorization", user1.authorization);
    expect(trade.status).toBe(200);
    expect(trade.body.transaction).toBeDefined();
    expect(trade.body.transaction.errorMessage).toBeTruthy();
});

it("MARKET HOURS: sells (paper broker)", async () => {
    const trade = await api.post(`/broker/paper/${user1.accounts.paper}/trade`)
        .send({ symbol: "XOM", quantity: 2, direction: "buy" })
        .set("Authorization", user1.authorization);
    expect(trade.status).toBe(200);

    const sale = await api.post(`/broker/paper/${user1.accounts.paper}/trade`)
        .send({ symbol: "XOM", quantity: 1, direction: "sell" })
        .set("Authorization", user1.authorization);
    expect(sale.status).toBe(200);
    expect(sale.body.transaction).toBeDefined();
    expect(sale.body.transaction.transactionId).toBeTruthy();

    const getPositions = await api.get(`/broker/paper/${user1.accounts.paper}/positions`)
        .set("Authorization", user1.authorization);
    expect(getPositions.status).toBe(200);
    const check = getPositions.body.positions.find(p => p.symbol === "XOM");
    expect(check).toBeDefined();
    expect(check.quantity).toBe(1);
});

it("sells (cryptosim)", async () => {
    const trade = await api.post(`/broker/cryptosim/${user1.accounts.cryptosim}/trade`)
        .send({ symbol: "bitcoin-cash", quantity: 12.5, direction: "buy" })
        .set("Authorization", user1.authorization);
    expect(trade.status).toBe(200);

    const sale = await api.post(`/broker/cryptosim/${user1.accounts.cryptosim}/trade`)
        .send({ symbol: "bitcoin-cash", quantity: 1.5, direction: "sell" })
        .set("Authorization", user1.authorization);
    expect(sale.status).toBe(200);
    expect(sale.body.transaction).toBeDefined();
    expect(sale.body.transaction.transactionId).toBeTruthy();

    const getPositions = await api.get(`/broker/cryptosim/${user1.accounts.cryptosim}/positions`)
        .set("Authorization", user1.authorization);
    expect(getPositions.status).toBe(200);
    const check = getPositions.body.positions.find(p => p.symbol === "bitcoin-cash");
    expect(check).toBeDefined();
    expect(check.quantity).toBe(11);
});

it("shares balances between paper broker and cryptosim", async () => {
    let accounts = await api.get(`/broker/paper/${user1.accounts.paper}`)
        .set("Authorization", user1.authorization);
    expect(accounts.status).toBe(200);
    const paperInitialBalance = accounts.body.balance.cashBalance;

    accounts = await api.get(`/broker/cryptosim/${user1.accounts.cryptosim}`)
        .set("Authorization", user1.authorization);
    expect(accounts.status).toBe(200);
    const cryptosimInitialBalance = accounts.body.balance.cashBalance;

    expect(paperInitialBalance).toBe(cryptosimInitialBalance);

    let trade = await api.post(`/broker/cryptosim/${user1.accounts.cryptosim}/trade`)
        .send({ symbol: "bitcoin-cash", quantity: 20, direction: "buy" })
        .set("Authorization", user1.authorization);
    expect(trade.status).toBe(200);

    trade = await api.post(`/broker/paper/${user1.accounts.paper}/trade`)
        .send({ symbol: "JPM", quantity: 10, direction: "buy" })
        .set("Authorization", user1.authorization);
    expect(trade.status).toBe(200);

    accounts = await api.get(`/broker/paper/${user1.accounts.paper}`)
        .set("Authorization", user1.authorization);
    expect(accounts.status).toBe(200);
    const paperFinalBalance = accounts.body.balance.cashBalance;

    accounts = await api.get(`/broker/cryptosim/${user1.accounts.cryptosim}`)
        .set("Authorization", user1.authorization);
    expect(accounts.status).toBe(200);
    const cryptosimFinalBalance = accounts.body.balance.cashBalance;

    expect(paperFinalBalance).toBe(cryptosimFinalBalance);
    expect(paperFinalBalance).toBeLessThan(paperInitialBalance);
    expect(cryptosimFinalBalance).toBeLessThan(cryptosimInitialBalance);
}, 20000);
