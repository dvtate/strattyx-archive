const db = require("../../db");
const debug = require("debug")("frontend:withdraw")

module.exports = async (req, res) => {
    const { strategyId } = req.body;
    if (!strategyId) return res.status(400).send("Missing strategyId");
    const userId = req.session.userId;

    const checkListedAlready = await db.queryProm(`SELECT 1
        FROM marketStrategies M INNER JOIN strategies S ON S.strategyId=M.strategyId
        WHERE S.strategyId=? AND S.userId=?`,
        [strategyId, userId], true);
    /* istanbul ignore next */
    if (checkListedAlready instanceof Error) return res.status(500).send(checkListedAlready.message);
    if (!checkListedAlready.length) return res.status(400).send("Strategy not listed by user");

    const delMarketStrategy = await db.queryProm(`DELETE FROM marketStrategies WHERE strategyId=?`,
        [strategyId]);
    /* istanbul ignore next */
    if (delMarketStrategy instanceof Error) return res.status(500).send(delMarketStrategy.message);
    debug("Strategy removed from marketplace: %d", strategyId);
    return res.send("Strategy removed from market")
}
