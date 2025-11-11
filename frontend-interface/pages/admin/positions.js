const db = require("../../db");

module.exports = async (req, res) => {
    const brokerId = req.params.brokerId;
    const getBroker = await db.queryProm(
        `SELECT b.firm, a.brokerAccountId
        FROM brokers b INNER JOIN accounts a ON a.brokerId=b.brokerId
        WHERE b.brokerId=?`,
        [brokerId], true
    )
    /* istanbul ignore next */
    if (getBroker instanceof Error) return res.status(500).send(getBroker.message);
    const [{ firm, brokerAccountId }] = getBroker;

    const query = firm === "paper"
        ? `SELECT p.symbol, p.quantity, SUM(t.quantity * t.unitPrice) / SUM(t.quantity) avgPrice
        FROM paperBrokerPositions p
        LEFT JOIN paperBrokerTransactions t ON t.paperBrokerAccountId=p.paperBrokerAccountId AND t.symbol=p.symbol
        WHERE p.paperBrokerAccountId=?
        GROUP BY p.symbol, p.quantity
        ORDER BY 2 DESC`
        : `SELECT p.symbol, p.quantity, SUM(t.quantity * t.unitPrice) / SUM(t.quantity) avgPrice
        FROM cryptosimBrokerPositions p
        LEFT JOIN cryptosimBrokerTransactions t ON t.cryptosimBrokerAccountId=p.cryptosimBrokerAccountId AND t.symbol=p.symbol
        WHERE p.cryptosimBrokerAccountId=?
        GROUP BY p.symbol, p.quantity
        ORDER BY 2 DESC`;

    const positions = await db.queryProm(query, [brokerAccountId], true);
    /* istanbul ignore next */
    if (positions instanceof Error) return res.status(500).send(positions.message);

    return res.send({ positions });
}
