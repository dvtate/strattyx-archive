const db = require("../../db");
const debug = require("debug")("frontend:market:lease")

/**
 * Serves **POST** `/market/lease`. Copies a strategy from the market to
 * the user's own list of strategies.
 *
 * @param {Express.Request}  req
 *      req.body.strategyId: StrategyId to copy.
 *      req.body.accountId: StrattyX AccountId to assign the strategy to.
 * @param {Express.Response} res
 */
module.exports = async (req, res) => {
    const { strategyId, accountId } = req.body;
    const userId = req.session.userId;

    if (!strategyId) {
        debug("Missing strategyId");
        return res.status(400).send("Missing strategyId to lease");
    }
    if (!accountId) {
        debug("Missing accountId");
        return res.status(400).send("Missing accountId");
    }

    const getCheckAccount = await db.queryProm(`SELECT 1
        FROM accounts A INNER JOIN brokers B ON B.brokerId=A.brokerId
        WHERE B.userId=? AND A.accountId=?`,
        [userId, accountId], true);
    /* istanbul ignore next */
    if (getCheckAccount instanceof Error) return res.status(500).send(getCheckAccount.message);
    if (!getCheckAccount.length) return res.status(400).send(`Invalid accountId ${accountId}`)

    const getDuplicate = await db.queryProm(`SELECT strategyId
        FROM strategies WHERE accountId=? AND originalStrategyId=?`,
        [accountId, strategyId], true);
    /* istanbul ignore next */
    if (getDuplicate instanceof Error) return res.status(500).send(getDuplicate.message);

    if (getDuplicate.length > 0) {
        // just send the "new" strategyId back, because maybe it was just
        // a retry
        return res.send(getDuplicate[0].strategyId.toString())
    }

    const getMarketStrategy = await db.queryProm(`SELECT description, leasePrice
        FROM marketStrategies WHERE strategyId=?`, [strategyId], true);
    /* istanbul ignore next */
    if (getMarketStrategy instanceof Error) return res.status(500).send(getMarketStrategy.message);
    if (!getMarketStrategy.length) return res.status(400).send("Strategy not listed in the market");

    const { description, leasePrice } = getMarketStrategy[0];

    const getStrategy = await db.queryProm(`SELECT symbol, symbolType,
            buyCondition, sellCondition, buyTriggered, sellTriggered,
            buyQuantity, sellQuantity, buyUnit, sellUnit, duration
        FROM strategies
        WHERE strategyId=?`, [strategyId], true);
    /* istanbul ignore next */
    if (getStrategy instanceof Error) return res.status(500).send(getStrategy.message);
    if (!getStrategy.length) return res.status(400).send("Strategy not found");
    const { symbol, symbolType, buyCondition, sellCondition,
        buyQuantity, buyUnit, duration } = getStrategy[0];

    const sellQuantity = buyQuantity;
    const sellUnit = buyUnit;
    const endTs = Date.now() + duration;

    // make sure they don't have any strategies that fit same bill
    const getSameSymbol = await db.queryProm(`SELECT strategyId FROM strategies WHERE
        userId=? AND symbol=? AND accountId=?`,
        [userId, symbol, accountId], true);
    /* istanbul ignore next */
    if (getSameSymbol instanceof Error) return res.status(500).send(getSameSymbol.message);
    if (getSameSymbol.length) {
        debug("Skipping creation of similar strategy")
        return res.status(400).send("user already has similar strategy (symbol+brokerid)");
    }

    let newStrategyId;
    for (; ;) {
        newStrategyId = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER)
        // try to add to table
        const newStrategy = await db.queryProm(`INSERT INTO strategies (strategyId, enterprise, symbol, symbolType, buyCondition, sellCondition,
                description, buyQuantity, sellQuantity, buyUnit, sellUnit, accountId,
                userId, duration, endTs, originalStrategyId)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [newStrategyId, 0, symbol, symbolType,
                buyCondition, sellCondition, description, buyQuantity,
                sellQuantity, buyUnit, sellUnit,
                accountId, userId,
                duration, endTs, strategyId
            ]);

        /* istanbul ignore else */
        if (!(newStrategy instanceof Error)) break; // success

        /* istanbul ignore next */
        if (!newStrategy.message.match(/Duplicate entry '.+' for key 'PRIMARY'/)) {
            // some error we are not expecting
            debug("lease: %O", newStrategy);
            return res.status(500).send(newStrategy.message);
        }
    }

    const addTransaction = await db.queryProm(`INSERT INTO marketTransactions
        (userId, strategyId, amount, timeOfDay) VALUES (?, ?, ?, NOW(4))`,
        [userId, leasePrice, strategyId])
    /* istanbul ignore next */
    if (addTransaction instanceof Error) return res.status(500).send(addTransaction.message);
    /* istanbul ignore next */
    if (addTransaction.affectedRows !== 1) {
        // should never happen...
        debug("Affected rows not 1! Value=%d", addTransaction.affectedRows)
        return res.status(500).send("Error recording transaction")
    }

    const updateCounter = await db.queryProm(`UPDATE marketStrategies
        SET totalUsers=totalUsers+1
        WHERE strategyId=?`, [strategyId]);
    /* istanbul ignore next */
    if (updateCounter instanceof Error) return res.status(500).send(updateCounter.message);

    return res.send(newStrategyId.toString())
}
