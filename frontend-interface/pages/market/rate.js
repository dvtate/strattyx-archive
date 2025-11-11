const db = require("../../db");
const debug = require("debug")("frontend:market")

module.exports = async (req, res) => {
    const { strategyId, rating } = req.body;
    const userId = req.session.userId;

    /*
    req.body = {
        rating: 3,
        strategyId: 321342134213242134,
    }
    */

    if (!strategyId) return res.status(400).send("The strategyId must be specified");

    if (!rating || rating < 1 || rating > 5) {
        debug("Rate: Invalid rating '%s'", rating);
        return res.status(400).send("The rating must be between 1 and 5");
    }

    // Some sanity check: the strategy must be offered in the marketplace
    // Otherwise we don't want rates to be recorded before it is
    const getMarketStrategy = await db.queryProm(`SELECT strategyId
        FROM marketStrategies WHERE strategyId=?`, [strategyId], true);
    /* istanbul ignore next */
    if (getMarketStrategy instanceof Error) return res.status(500).send(getMarketStrategy.message);

    if (!getMarketStrategy.length) {
        debug("Rate: Strategy %d is not in the marketplace", strategyId);
        return res.status(400).send("Strategy is not being offered in the marketplace");
    }

    // Let's check if the user bought this strategy
    const getOwnStrategy = await db.queryProm(`SELECT 1
        FROM strategies
        WHERE userId=? AND originalStrategyId=?
        LIMIT 1`,
        [userId, strategyId], true);
    /* istanbul ignore next */
    if (getOwnStrategy instanceof Error) return res.status(500).send(getOwnStrategy.message);

    if (!getOwnStrategy.length) {
        debug("Rate: User does not own strategy %d", strategyId);
        return res.status(400).send("User does not own this strategy")
    }

    // We will REPLACE INTO so that a previous rate can be changed by the user
    const insRate = await db.queryProm(`REPLACE INTO marketRates (userId, strategyId, rate, timeOfDay)
        VALUES (?, ?, ?, NOW())`,
        [userId, strategyId, rating]);
    /* istanbul ignore next */
    if (insRate instanceof Error) return res.status(500).send(insRate.message);

    // Now we recalculate the average and count based on the new whole set
    const updateStrategy = await db.queryProm(`UPDATE
        marketStrategies M,
        (SELECT strategyId, AVG(rate) avgReview, COUNT(1) numReviews FROM marketRates GROUP BY strategyId) R
    SET M.avgReview=R.avgReview, M.numReviews=R.numReviews
    WHERE R.strategyId=M.strategyId AND M.strategyId=?`, [strategyId]);
    /* istanbul ignore next */
    if (updateStrategy instanceof Error) return res.status(500).send(updateStrategy.message);

    return res.send("ok")
}
