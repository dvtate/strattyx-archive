const db = require("../../db");

/**
 * Handles **POST** `/market/offer`. Adds a strategy to the list of
 * market strategies.
 *
 * @param {Express.Request}  req
 *      req.body.strategyId: Strategy to add to the market.
 *      req.body.description: Public cescription of the listing in the market.
 *      req.body.price: Price for leasing the strategy.
 * @param {Express.Response} res
 */
module.exports = async (req, res) => {
    const { strategyId, description, price } = req.body;
    const userId = req.session.userId;

    if (!strategyId) return res.status(400).send("Missing strategyId");
    if (!description) return res.status(400).send("Missing description");
    if (!price || !(Number(price) > 0)) return res.status(400).send("Missing price");

    const checkStrategy = await db.queryProm(`SELECT strategyId FROM strategies
        WHERE strategyId=? AND userId=? AND originalStrategyId IS NULL`,
        [strategyId, userId], true);
    /* istanbul ignore next */
    if (checkStrategy instanceof Error) return res.status(500).send(checkStrategy.message);
    if (!checkStrategy.length) return res.status(400).send("Strategy not found");

    const checkListedAlready = await db.queryProm(`SELECT strategyId FROM marketStrategies WHERE strategyId=?`,
        [strategyId], true);
    /* istanbul ignore next */
    if (checkListedAlready instanceof Error) return res.status(500).send(checkListedAlready.message);
    if (checkListedAlready.length) return res.status(400).send("Strategy already listed");

    const addMarketStrategy = await db.queryProm(`INSERT INTO marketStrategies (strategyId, description, leasePrice, sharedDate)
            VALUES (?, ?, ?, NOW())`,
        [strategyId, description, price]);
    /* istanbul ignore next */
    if (addMarketStrategy instanceof Error) return res.status(500).send(addMarketStrategy.message);
    /* istanbul ignore next */
    if (!addMarketStrategy.affectedRows) {
        // should never happen?
        return res.status(500).send("Strategy not listed, please try again")
    }
    return res.send("success")
}
