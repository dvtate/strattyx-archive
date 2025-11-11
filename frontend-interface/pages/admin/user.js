const db = require("../../db");

module.exports = async (req, res) => {
    try {
        const { email } = req.params;
        const getUser = await db.queryProm(
            `SELECT u.userId, u.firstName, u.lastName, u.username, u.email, u.enterprise, u.creationDate, u.onboardingSurvey,
            u.emailValidationCode, u.emailValidated, u.passwordResetExpiration, u.noEmailNotifs,
            u.simulatorCashBalance, u.allowDayTrading, u.managerId, u.managerApproved, u.creationIp,
            m.managerName,
            at.countLogin, at.countManagerLogin, at.countActiveLogin, at.lastLoginDate,
            la.countLoginFailures60min, countLoginFailures5min
        FROM users u
        LEFT JOIN managers m ON m.managerId=u.managerId
        LEFT JOIN (
            SELECT userId, SUM(NOT manager) countLogin, SUM(manager) countManagerLogin,
                SUM(NOT manager AND authTokenExpiration > NOW()) countActiveLogin,
                MAX(IF(manager, NULL, authTokenExpiration)) - interval 2 hour lastLoginDate
            FROM authTokens
            GROUP BY userId
        ) at ON at.userId=u.userId
        LEFT JOIN (
            SELECT userId, COUNT(1) countLoginFailures60min, SUM(attemptDate + interval 5 minute > NOW()) countLoginFailures5min
            FROM loginAttempts WHERE attemptDate + interval 60 minute > NOW()
            GROUP BY userId
        ) la ON la.userId=u.userId
        WHERE u.email=?`,
            [email], true);
        /* istanbul ignore next */
        if (getUser instanceof Error) return res.status(500).send(getUser.message);
        if (!getUser.length) return res.status(404).send({ message: "User not found" });
        const user = getUser[0];

        const strategies = await db.queryProm(
            `SELECT s.strategyId, s.symbol, s.symbolType, s.buyCondition, s.sellCondition, s.description, s.buyTriggered, s.sellTriggered,
            s.buyQuantity, s.sellQuantity, s.buyUnit, s.sellUnit, s.accountId, s.endTs, s.strategyType, s.startTs, s.manualTrade, s.gains,
            CASE WHEN s.totalBuy <> 0 THEN s.gains / s.totalBuy END gainsPercent, s.totalBuy,
            a.brokerId, b.firm
            FROM strategies s
            LEFT JOIN accounts a ON a.accountId=s.accountId
            LEFT JOIN brokers b ON b.brokerId=a.brokerId
            WHERE s.userId=?
            ORDER BY s.startTs DESC`,
            [user.userId], true);
        /* istanbul ignore next */
        if (strategies instanceof Error) return res.status(500).send(strategies.message);
        user.strategies = strategies;

        const brokers = await db.queryProm(
            `SELECT b.brokerId, b.firm, b.error, b.errorMessage, COUNT(a.accountId) accountCount, SUM(strategyCount) strategyCount,
                IFNULL(SUM(pb.countPositions), 0) + IFNULL(SUM(pc.countPositions), 0) positionCount
            FROM brokers b
            LEFT JOIN accounts a ON a.brokerId=b.brokerId
            LEFT JOIN (
                SELECT accountId, COUNT(1) strategyCount
                FROM strategies
                GROUP BY accountId
            ) s ON s.accountId=a.accountId
            LEFT JOIN (
                SELECT a1.paperBrokerAccountId, COUNT(1) countPositions
                FROM paperBrokerAccounts a1
                INNER JOIN paperBrokerPositions p ON p.paperBrokerAccountId=a1.paperBrokerAccountId
                GROUP BY a1.paperBrokerAccountId
            ) pb ON pb.paperBrokerAccountId=a.brokerAccountId
            LEFT JOIN (
                SELECT a2.cryptosimBrokerAccountId, COUNT(1) countPositions
                FROM cryptosimBrokerAccounts a2
                INNER JOIN cryptosimBrokerPositions p ON p.cryptosimBrokerAccountId=a2.cryptosimBrokerAccountId
                GROUP BY a2.cryptosimBrokerAccountId
            ) pc ON pc.cryptosimBrokerAccountId=a.brokerAccountId
            WHERE b.userId=?
            GROUP BY b.brokerId`,
            [user.userId], true
        );
        if (brokers instanceof Error) return res.status(500).send(brokers.message);
        user.brokers = brokers;

        const transactions = await db.queryProm(
            `SELECT t.transactionId, b.firm, t.timeOfDay, t.symbol, t.isBuy, t.numShares, t.strategyId,
                s.description strategyDescription, t.brokerTransactionId, t.pricePerShare
            FROM transactions t
            LEFT JOIN accounts a ON a.accountId=t.accountId
            LEFT JOIN brokers b ON b.brokerId=a.brokerId
            LEFT JOIN strategies s ON s.strategyId=t.strategyId
            WHERE t.userId=?
            ORDER BY t.timeOfDay DESC`,
            [user.userId], true);
        if (transactions instanceof Error) return res.status(500).send(transactions.message);
        user.transactions = transactions;

        return res.send(user);
    } catch (e) {
        res.send({ message: e.message })
    }
}
