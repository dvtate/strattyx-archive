const db = require("../../db");
const debug = require("debug")("frontend:strategy:get");

module.exports = async (req, res) => {
    debug("deprecated endpoint called");
    const strategyId = req.params.id;
    const userId = req.session.userId;

    const getStrategy = await db.queryProm(`SELECT symbol, symbolType,
            buyCondition, sellCondition, buyTriggered, sellTriggered,
            buyQuantity, sellQuantity, buyUnit, sellUnit, strategyType,
            duration, startTs, endTs, originalStrategyId,
            accountId, description, enterprise
        FROM strategies WHERE userId=? AND strategyId=?`,
        [userId, strategyId], true);
    /* istanbul ignore next */
    if (getStrategy instanceof Error) {
        debug({ getStrategy });
        return res.status(500).send("database error");
    }
    if (!getStrategy.length) return res.status(400).send(`Strategy not found: ${strategyId}`);

    const { symbol, symbolType,
        buyCondition, sellCondition, buyTriggered, sellTriggered,
        buyQuantity, sellQuantity, buyUnit, sellUnit, strategyType,
        duration, startTs, endTs, originalStrategyId,
        accountId, description, enterprise } = getStrategy[0];

    return res.send({
        strategyId,
        symbol, symbolType,
        buyCondition, sellCondition, buyTriggered, sellTriggered,
        buyQuantity, sellQuantity, buyUnit, sellUnit, strategyType,
        duration, startTs, endTs, originalStrategyId,
        accountId, description, enterprise
    });
}
