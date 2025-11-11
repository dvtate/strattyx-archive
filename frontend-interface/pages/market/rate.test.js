const api = require('supertest')(require("../../"));

const user1 = {
    firstName: "Test-market-rate1",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};
const user2 = {
    firstName: "Test-market-rate2",
    lastName: "Test",
    username: "test" + Date.now().toString() + "-" + Math.random().toString(),
    password: Math.random().toString(),
    email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
    surveyResults: "nothing",
};

beforeAll(async () => {
    user1.token = (await api.post("/signup?test=1").send(user1)).text;
    user1.accountId = await getPaperAccountId(user1.token);
    user2.token = (await api.post("/signup?test=1").send(user2)).text;
    user2.accountId = await getPaperAccountId(user2.token);
});
afterAll(() => api.delete("/user/test").set("Authorization", `Bearer ${user1.token}`));

const getPaperAccountId = async (token) => {
    const getAccounts = await api.get("/user/accounts").set("Authorization", `Bearer ${token}`);
    return getAccounts.body.find(acct => acct.firm === "paper").accountId;
}

const createOfferLease = async () => {
    const strategy1 = {
        description: "Buys when it's low, sells when it's high" + Math.random().toString(),
        symbol: "A" + Math.floor(Math.random() * 100000).toString(),
        symbolType: "equity",
        buyCondition: "1 now +",
        sellCondition: "2 now -",
        buyQuantity: 1,
        sellQuantity: 1,
        buyUnit: "shares",
        sellUnit: "shares",
        duration: 1000 * 60 * 60 * 24 * 30,
        accountId: user1.accountId,
    };
    const strategyId = Number((await api
        .post("/strategy/create")
        .send(strategy1)
        .set("Authorization", `Bearer ${user1.token}`))
        .text);
    await api.post("/market/offer")
        .send({ strategyId, description: "Best strategy", price: 1.25 })
        .set("Authorization", `Bearer ${user1.token}`);
    await lease(strategyId, user2);
    return strategyId;
}

const lease = (strategyId, user) =>
    api.post("/market/lease")
        .send({ strategyId, accountId: user.accountId })
        .set("Authorization", `Bearer ${user.token}`)

it("rates a strategy", async () => {
    const strategyId = await createOfferLease();
    const res = await api.post("/market/rate")
        .send({ strategyId, rating: 5 })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.text).toBe("ok");
    expect(res.status).toBe(200);

    const check = await api.post("/market/list")
        .send({ filter: [{ field: "strategyId", op: "=", value: strategyId }] })
        .set("Authorization", `Bearer ${user2.token}`);
    expect(check.body[0].numReviews).toBe(1);
    expect(check.body[0].avgReview).toBe(5);
});

it("does not rate a strategy with wrong parameters", async () => {
    const strategyId = await createOfferLease();
    let res;
    res = await api.post("/market/rate")
        .send({ strategyId, rating: 6 })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.status).toBe(400);

    res = await api.post("/market/rate")
        .send({ strategyId })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.status).toBe(400);

    res = await api.post("/market/rate")
        .send({ rating: 3 })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.status).toBe(400);

    const check = await api.post("/market/list")
        .send({ filter: [{ field: "strategyId", op: "=", value: strategyId }] })
        .set("Authorization", `Bearer ${user2.token}`);
    expect(check.body[0].numReviews).toBe(0);
    expect(check.body[0].avgReview).toBeFalsy();
});

it("does not rate a strategy the user doesn't own", async () => {
    const strategyId = await createOfferLease();
    const user3 = {
        firstName: "Test-market-rate2",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };
    user3.token = (await api.post("/signup?test=1").send(user3)).text;

    const res = await api.post("/market/rate")
        .send({ strategyId, rating: 4 })
        .set("Authorization", `Bearer ${user3.token}`)
    expect(res.status).toBe(400);

    const check = await api.post("/market/list")
        .send({ filter: [{ field: "strategyId", op: "=", value: strategyId }] })
        .set("Authorization", `Bearer ${user2.token}`);
    expect(check.body[0].numReviews).toBe(0);
    expect(check.body[0].avgReview).toBeFalsy();
});

it("updates a rating", async () => {
    const strategyId = await createOfferLease();
    let res;
    res = await api.post("/market/rate")
        .send({ strategyId, rating: 5 })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.text).toBe("ok");
    expect(res.status).toBe(200);

    res = await api.post("/market/rate")
        .send({ strategyId, rating: 1 })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.text).toBe("ok");
    expect(res.status).toBe(200);

    const check = await api.post("/market/list")
        .send({ filter: [{ field: "strategyId", op: "=", value: strategyId }] })
        .set("Authorization", `Bearer ${user2.token}`);
    expect(check.body[0].numReviews).toBe(1);
    expect(check.body[0].avgReview).toBe(1);
});

it("calculates average correctly", async () => {
    const user3 = {
        firstName: "Test-market-rate3",
        lastName: "Test",
        username: "test" + Date.now().toString() + "-" + Math.random().toString(),
        password: Math.random().toString(),
        email: Date.now().toString() + "-" + Math.random().toString() + "@test.com",
        surveyResults: "nothing",
    };
    user3.token = (await api.post("/signup?test=1").send(user3)).text;
    user3.accountId = await getPaperAccountId(user3.token);
    const strategyId = await createOfferLease();
    await lease(strategyId, user3);

    let res;
    // user2 rates 5
    res = await api.post("/market/rate")
        .send({ strategyId, rating: 5 })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.text).toBe("ok");

    // user3 rates 2
    res = await api.post("/market/rate")
        .send({ strategyId, rating: 2 })
        .set("Authorization", `Bearer ${user3.token}`)
    expect(res.text).toBe("ok");

    // user2 changes rating from 5 to 1
    res = await api.post("/market/rate")
        .send({ strategyId, rating: 1 })
        .set("Authorization", `Bearer ${user2.token}`)
    expect(res.text).toBe("ok");

    // final: 2 ratings or "1" and "2" averaging "1.5"
    const check = await api.post("/market/list")
        .send({ filter: [{ field: "strategyId", op: "=", value: strategyId }] })
        .set("Authorization", `Bearer ${user2.token}`);
    expect(check.body[0].numReviews).toBe(2);
    expect(check.body[0].avgReview).toBe(1.5);
});
