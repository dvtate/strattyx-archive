const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-market-offer1",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};
const strategy1 = {
    description: "Buys when it's low, sells when it's high",
    symbol: "ABC",
    symbolType: "equity",
    buyCondition: "1 now +",
    sellCondition: "2 now -",
    buyQuantity: 1,
    sellQuantity: 1,
    buyUnit: "shares",
    sellUnit: "shares",
    duration: 1000 * 60 * 60 * 24 * 30,
};
const strategy2 = {
    description: "Best China stocks",
    symbol: "ABC",
    symbolType: "equity",
    buyCondition: "1 now +",
    sellCondition: "2 now -",
    buyQuantity: 1,
    sellQuantity: 1,
    buyUnit: "shares",
    sellUnit: "shares",
    duration: 1000 * 60 * 60 * 24 * 30,
};
const strategy3 = {
    description: "Defense news",
    symbol: "HWW",
    symbolType: "equity",
    buyCondition: "1 now +",
    sellCondition: "2 now -",
    buyQuantity: 1,
    sellQuantity: 1,
    buyUnit: "shares",
    sellUnit: "shares",
    duration: 1000 * 60 * 60 * 24 * 30,
};
let accountId;

beforeAll(async () => {
    user1.token = (await api.post("/signup?test=1").send(user1)).text;
    accountId = await getPaperAccountId(user1.token);
    strategy1.accountId = accountId;
    strategy2.accountId = accountId;
    strategy3.accountId = accountId;
    let offer;

    strategy1.strategyId = Number((await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`))
        .text);
    offer = await api.post("/market/offer")
        .send({ strategyId: strategy1.strategyId, description: "Best strategy", price: 1.25 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(offer.status).toBe(200);
    strategy2.strategyId = Number((await api
        .post("/strategy/create")
        .send(strategy2)
        .set("Authorization", `Bearer ${user1.token}`))
        .text);
    offer = await api.post("/market/offer")
        .send({ strategyId: strategy2.strategyId, description: "Second best strategy", price: 2.25 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(offer.status).toBe(200);
    strategy3.strategyId = Number((await api
        .post("/strategy/create")
        .send(strategy3)
        .set("Authorization", `Bearer ${user1.token}`))
        .text);
    offer = await api.post("/market/offer")
        .send({ strategyId: strategy3.strategyId, description: "Awesome strategy", price: 10 })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(offer.status).toBe(200);
});
afterAll(() => api.delete("/user/test").set("Authorization", `Bearer ${user1.token}`));

const getPaperAccountId = async (token) => {
    const getAccounts = await api.get("/user/accounts").set("Authorization", `Bearer ${token}`);
    return getAccounts.body.find(acct => acct.firm === "paper").accountId;
}

it("lists all strategies", async () => {
    const sortedList = [strategy1.strategyId, strategy2.strategyId, strategy3.strategyId].sort();

    let res = await api.post("/market/list")
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.body).toBeDefined();
    expect(res.body.length).toBeGreaterThanOrEqual(3);
    // for the strategies to appear, sorting must be sharedDate DESC, which as of this
    // writing is the default. If the default changes, the 200 limit per query will make
    // the next tests fail.
    let idList = res.body.filter(s => sortedList.includes(s.strategyId)).map(s => s.strategyId).sort();
    expect(idList).toStrictEqual(sortedList);

    res = await api.post("/market/list")
        .send({ filter: [] })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.body).toBeDefined();
    expect(res.body.length).toBeGreaterThanOrEqual(3);
    const shortList = res.body.filter(s => sortedList.includes(s.strategyId));
    idList = shortList.map(s => s.strategyId).sort();
    expect(idList).toStrictEqual(sortedList);

    const s1 = shortList.find(s => s.strategyId === strategy1.strategyId);
    expect(s1).toBeDefined();
    expect(s1.strategyId).toBe(strategy1.strategyId);
    expect(s1.description).toBe("Best strategy");
    expect(s1.leasePrice).toBe(1.25);
    expect(s1.numReviews).toBeGreaterThanOrEqual(0);
    expect(s1.totalUsers).toBeGreaterThanOrEqual(0);
    expect(s1.sharedDate).toBeDefined();
    expect(new Date(s1.sharedDate)).toBeTruthy();
});

it("rejects listing with wrong parameters", async () => {
    let res;
    res = await api.post("/market/list")
        .send({ direction: "UP" })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    res = await api.post("/market/list")
        .send({ sort: "color" })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    res = await api.post("/market/list")
        .send({ filter: "hello" })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);

    res = await api.post("/market/list")
        .send({ filter: [{ field: "description", op: "%", value: 10 }] })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(400);
});

it("filters strategies by description", async () => {
    const res = await api.post("/market/list")
        .send({
            filter: [
                { field: "description", op: "LIKE", value: "best" }
            ]
        })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.body).toBeDefined();
    expect(res.body.length).toBeGreaterThanOrEqual(2);
    const sortedList = [strategy1.strategyId, strategy2.strategyId].sort();
    const filteredList = res.body.filter(s => sortedList.includes(s.strategyId)).map(s => s.strategyId).sort();
    expect(filteredList).toStrictEqual(sortedList);
});

it("filters strategies by price", async () => {
    const res = await api.post("/market/list")
        .send({
            filter: [
                { field: "leasePrice", op: ">=", value: "5" }
            ]
        })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.body).toBeDefined();
    expect(res.body.length).toBeGreaterThanOrEqual(1);
    expect(res.body.map(s => s.strategyId)).toContain(strategy3.strategyId);
});

it("sorts strategies by price descending", async () => {
    const res = await api.post("/market/list")
        .send({
            direction: "DESC",
            sort: "leasePrice"
        })
        .set("Authorization", `Bearer ${user1.token}`);
    expect(res.status).toBe(200);
    expect(res.body).toBeDefined();
    expect(res.body.length).toBeGreaterThanOrEqual(3);
    let previous;
    res.body.forEach(s => {
        if (previous) expect(s.leasePrice).toBeLessThanOrEqual(previous);
        previous = s.leasePrice;
    })
});
