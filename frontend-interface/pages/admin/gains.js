const db = require("../../db");

module.exports = async (req, res) => {
    try {
        const topUsers = await db.queryProm(`
            SELECT g.userId, u.email, CONCAT_WS(' ', u.firstName, u.lastName) name,
                g.gains, g.strategyCount, t.transactionCount, g.gains / g.totalBuy gainsPercent
            FROM (
                SELECT s.userId, SUM(s.gains) gains, COUNT(1) strategyCount,
                    SUM(s.totalBuy) totalBuy
                FROM strategies s
                WHERE gains IS NOT NULL AND s.totalBuy <> 0
                GROUP BY s.userId
            ) g
            INNER JOIN users u ON u.userId=g.userId
            LEFT JOIN (
                SELECT userId, COUNT(1) transactionCount
                FROM transactions
                WHERE pricePerShare IS NOT NULL
                GROUP BY userId
            ) t ON t.userId=g.userId
            WHERE g.totalBuy <> 0
            ORDER BY g.gains / g.totalBuy DESC
            LIMIT 15`,
            [], true);
        /* istanbul ignore next */
        if (topUsers instanceof Error) return res.status(500).send(topUsers.message);

        const topStrategies = await db.queryProm(`
            SELECT s.strategyId, u.email, CONCAT_WS(' ', u.firstName, u.lastName) name,
                s.description, s.buyCondition, s.sellCondition, s.strategyType,
                s.symbolType, s.symbol, s.gains, t.transactionCount,
                s.gains / s.totalBuy gainsPercent
            FROM strategies s
            INNER JOIN users u ON u.userId=s.userId
            LEFT JOIN (
                SELECT strategyId, COUNT(1) transactionCount
                FROM transactions
                WHERE pricePerShare IS NOT NULL
                GROUP BY strategyId
            ) t ON t.strategyId=s.strategyId
            WHERE s.totalBuy <> 0
            ORDER BY s.gains / s.totalBuy DESC
            LIMIT 15`,
            [], true);
        /* istanbul ignore next */
        if (topStrategies instanceof Error) return res.status(500).send(topStrategies.message);

        return res.send({ topUsers, topStrategies });
    } catch (e) {
        res.send({ message: e.message })
    }
}
