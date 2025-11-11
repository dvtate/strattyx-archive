const db = require("../../db");

module.exports = async (req, res) => {
    const stats = await db.queryProm(
        `SELECT COUNT(1) c, 0 ca, 0 gains, 0 gainsPercent FROM users
        UNION ALL
        SELECT COUNT(1) c, SUM(endTs > ?) ca, SUM(gains) gains, CASE WHEN SUM(totalBuy) <> 0 THEN SUM(gains)/SUM(totalBuy) END gainsPercent
        FROM strategies`,
        [Date.now()], true
    );
    /* istanbul ignore next */
    if (stats instanceof Error) return res.status(500).send(stats.message);

    const loggedUsers = await db.queryProm(
        `SELECT CONCAT_WS(' ', u.firstName, u.lastName) name, u.email,
            LEFT(at.authToken, 5) authToken, at.authTokenExpiration - interval 2 hour login
        FROM authTokens at
        LEFT JOIN users u ON u.userId=at.userId
        WHERE at.authTokenExpiration>NOW()
        ORDER BY at.authTokenExpiration
        LIMIT 50`,
        [], true);
    /* istanbul ignore next */
    if (loggedUsers instanceof Error) return res.status(500).send(loggedUsers.message);

    const limit = loggedUsers.length < 20 ? 20 : loggedUsers.length;
    const recentTransactions = await db.queryProm(
        `SELECT t.transactionId, CONCAT_WS(' ', u.firstName, u.lastName) name, u.email,
            t.timeOfDay, s.symbolType, t.symbol, t.isBuy, t.numShares, t.pricePerShare,
            s.description, s.buyCondition, s.sellCondition, t.strategyId
        FROM transactions t
        LEFT JOIN strategies s ON s.strategyId=t.strategyId
        LEFT JOIN users u ON u.userId=t.userId
        ORDER BY t.timeOfDay DESC
        LIMIT ${limit}`,
        [], true);
    /* istanbul ignore next */
    if (recentTransactions instanceof Error) return res.status(500).send(recentTransactions.message);

    return res.send({
        userCount: stats[0].c,
        strategyCount: stats[1].c,
        activeStrategyCount: stats[1].ca,
        gains: stats[1].gains,
        gainsPercent: stats[1].gainsPercent,
        loggedUsers,
        recentTransactions,
    });
}
