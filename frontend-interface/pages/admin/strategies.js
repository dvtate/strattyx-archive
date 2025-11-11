const db = require("../../db");

module.exports = async (req, res) => {
    try {
        const { strategyId } = req.params;
        const getStrategy = await db.queryProm(
            `SELECT s.strategyId, s.enterprise, s.symbol, s.symbolType,
            s.buyCondition, s.sellCondition, s.description, s.buyTriggered, s.sellTriggered,
            s.buyQuantity, s.sellQuantity, s.buyUnit, s.sellUnit, s.accountId,
            s.endTs, s.originalStrategyId, s.strategyType,
            s.startTs, s.manualTrade, s.gains,
            u.email userEmail, CONCAT_WS(' ', u.firstName, u.lastName) userName,
            s.totalBuy, CASE WHEN s.totalBuy <> 0 THEN s.gains / s.totalBuy END gainsPercent
        FROM strategies s
        LEFT JOIN users u ON u.userId = s.userId
        WHERE s.strategyId = ?`, [strategyId], true);
        /* istanbul ignore next */
        if (getStrategy instanceof Error) return res.status(500).send(getStrategy.message);
        const strategy = getStrategy[0];

        const transactions = await db.queryProm(
            `SELECT transactionId, timeOfDay, isBuy, numShares, pricePerShare, numShares * pricePerShare totalAmount
            FROM transactions
            WHERE strategyId = ?
            ORDER BY timeOfDay`,
            [strategyId], true
        );
        /* istanbul ignore next */
        if (transactions instanceof Error) return res.status(500).send(transactions.message);
        strategy.transactions = transactions;

        const getCurrentPrice = await db.queryProm(
            `SELECT ts, pricePerShare FROM lastQuote WHERE assetClass=? AND symbol=?`,
            [strategy.symbolType, strategy.symbol]
        );
        /* istanbul ignore next */
        if (getCurrentPrice instanceof Error) return res.status(500).send(getCurrentPrice.message);
        strategy.quote = getCurrentPrice[0];

        res.send(strategy);
    } catch (e) {
        res.status(500).send({ message: e.message });
    }
}