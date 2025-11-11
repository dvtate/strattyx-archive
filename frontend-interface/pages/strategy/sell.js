const db = require("../../db");
const { makeTrade } = require("./manual");
const debug = require("debug")("frontend:strategy:sell");

module.exports = async (req, res) => {
    if (!req.params.strategyId)
        return res.status(400).send("missing strategyId")
    const userId = req.session.userId;

    const [s] = await db.queryProm("SELECT strategyId, userId, symbol, buyQuantity, accountId FROM strategies WHERE strategyId=?",
        [req.params.strategyId], true);

    // strategy doesnt exist
    if (!s)
        return res.status(400).send("invalid strategy");

    // user doesn't own strategy
    if (s.userId != userId)
        return res.status(401).send("invalid strategy");

    let t;
    try {
        t = await makeTrade(userId, s.accountId, s.symbol, -s.buyQuantity);
    } catch (e) {
        debug("strategy/sell/makeTrade:", e);
    }

    if (!t || !t.transaction)
        return res.status(200).send("transaction failed");

    res.send("ok");

    db.queryProm(
        `INSERT INTO transactions (userId, accountId, timeOfDay,
            symbol, isBuy, numShares, strategyId, brokerTransactionId) VALUES
            (?, ?, NOW(4), ?, ?, ?, ?, ?)`,
        [
            userId,
            s.accountId,
            s.symbol,
            0,
            s.buyQuantity,
            s.strategyId,
            t.transaction.transactionId
        ], false);
};
