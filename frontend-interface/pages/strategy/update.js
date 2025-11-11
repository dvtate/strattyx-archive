const db = require("../../db");
const debug = require("debug")("frontend:strategy")
const request = require("request-promise-native");
const globals = require("../../globals");

module.exports = async (req, res) => {
    const strategyId = req.params.id;
    const { symbol, symbolType, buyCondition, sellCondition,
        description, buyQuantity, sellQuantity, buyUnit, sellUnit, accountId,
        duration } = req.body;
    const userId = req.session.userId;

    debug("Update strategy: %O", req.body);

    /* istanbul ignore next */
    if (!symbol) return res.status(400).send("Missing symbol to trade")
    /* istanbul ignore next */
    if (!buyCondition && !sellCondition)
        return res.status(400).send("Missing condition to buy/sell")
    /* istanbul ignore next */
    if (!buyQuantity && !sellQuantity)
        return res.status(400).send("Missing quantity to buy/sell")
    /* istanbul ignore next */
    if (!accountId)
        return res.status(400).send("Missing account to use for trading")

    // no date == run for 24hrs
    const durationGood = duration
        ? duration > 1000 * 60 * 60 * 24 * 100
            ? 1000 * 60 * 60 * 24 * 100
            : duration
        : 1000 * 60 * 60 * 24;
    const now = Date.now();
    const endTs = now + durationGood;

    const checkStrategy = await db.queryProm(`SELECT strategyId FROM strategies
        WHERE strategyId=? AND userId=? AND originalStrategyId IS NULL`,
        [strategyId, userId], true);
    /* istanbul ignore next */
    if (checkStrategy instanceof Error) return res.status(500).send(checkStrategy.message);
    if (!checkStrategy.length) return res.status(400).send("Strategy not found");

    const checkMarket = await db.queryProm("SELECT 1 yes FROM marketStrategies WHERE strategyId=?",
        [strategyId], true);
    /* istanbul ignore next */
    if (checkMarket instanceof Error) return res.status(500).send(checkMarket.message);
    if (checkMarket.length) return res.status(400).send("You can't modify a market strategy.");

    const getAccount = await db.queryProm(`SELECT 1
        FROM accounts A INNER JOIN brokers B ON B.brokerId=A.brokerId
        WHERE B.userId=? AND A.accountId=?`,
        [userId, accountId]);
    /* istanbul ignore next */
    if (getAccount instanceof Error) return res.status(500).send(getAccount.message);
    /* istanbul ignore next */
    if (getAccount.length === 0) return res.status(400).send("Account not found");

    const buyUnitGood = buyUnit || "shares";
    let sellQuantityGood = sellQuantity;
    let sellUnitGood = sellUnit;

    if (sellQuantity !== buyQuantity || sellUnit !== buyUnit) {
        const getEnterprise = await db.queryProm("SELECT enterprise FROM users WHERE userId=?",
            [userId], true);
        /* istanbul ignore next */
        if (getEnterprise instanceof Error) return res.status(500).send(getEnterprise.message);
        if (!getEnterprise.length) return res.status(500).send("User not found");
        const { enterprise } = getEnterprise[0];

        // if it's not enterprise strategy user must have symetric trading
        if (!enterprise) {
            sellQuantityGood = buyQuantity;
            sellUnitGood = buyUnit;
        }
    }

    // check conditions for syntax errors and optimize them for performance
    let buyConditionGood;
    let sellConditionGood;
    try {
        [buyConditionGood, sellConditionGood] = await Promise.all([
            request(globals.strategy_server_url + "/pp/check?condition=" + encodeURIComponent(buyCondition)),
            request(globals.strategy_server_url + "/pp/check?condition=" + encodeURIComponent(sellCondition)),
        ]);

        /* istanbul ignore next */
        if (buyConditionGood === "error")
            return res.status(400).send("syntax error in buy condition");
        /* istanbul ignore next */
        if (sellConditionGood === "error")
            return res.status(400).send("syntax error in sell condition");
    } catch (e) /* istanbul ignore next */ {
        buyConditionGood = buyCondition;
        sellConditionGood = sellCondition;
    }

    const e = await db.queryProm(`UPDATE strategies
            SET symbol=?, symbolType=?, buyCondition=?, sellCondition=?,
                description=?, buyQuantity=?, sellQuantity=?, buyUnit=?, sellUnit=?,
                accountId=?, duration=?, endTs=?
                WHERE strategyId=?`,
        [symbol.toLowerCase(), symbolType, buyConditionGood, sellConditionGood,
            description, buyQuantity, sellQuantityGood, buyUnitGood, sellUnitGood,
            accountId, durationGood, endTs,
            strategyId]);

    /* istanbul ignore next */
    if (e instanceof Error) {
        debug("create: %O", e);
        return res.status(500).send(e.message);
    }
    /* istanbul ignore next */
    if (!e.affectedRows) return res.status(500).send("Nothing was updated!");

    return res.send("Strategy updated.");
}
