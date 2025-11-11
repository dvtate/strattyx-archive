const db = require("../../db");
const { getAccountGains } = require("../financial/gains");

module.exports.subscriptions = (req, res) =>
    getSubscribersList(req, res, 1);

module.exports.pendingSubscriptions = (req, res) =>
    getSubscribersList(req, res, 0);

async function getSubscribersList(req, res, managerApproved) {
    const managerId = req.session.managerId;

    const getList = await db.queryProm(
        `SELECT userId, firstName, lastName, username, email
        FROM users WHERE managerId=? AND managerApproved=?`,
        [managerId, managerApproved]);
    /* istanbul ignore next */
    if (getList instanceof Error) return res.status(500).send(getList.message);

    const users = getList.map(u => ({
        userId: u.userId,
        firstName: u.firstName,
        lastName: u.lastName,
        username: u.username,
        email: u.email
    }));

    if (managerApproved) {
        const getStrategies = await db.queryProm(
            `SELECT u.userId, s.strategyId, s.symbolType
            FROM users u
            INNER JOIN strategies s ON s.userId=u.userId
            WHERE u.managerId=? AND managerApproved=1`,
            [managerId],
            true
        );
        /* istanbul ignore next */
        if (getStrategies instanceof Error) return res.status(500).send(getStrategies.message);

        users.forEach(u =>
            u.strategies = getStrategies
                .filter(s => s.userId === u.userId)
                .map(s => ({
                    strategyId: s.strategyId,
                    symbolType: s.symbolType,
                })));

        const getAccounts = await db.queryProm(
            `SELECT u.userId, b.firm, a.accountId, a.brokerAccountId
            FROM users u
            INNER JOIN brokers b ON b.userId=u.userId AND firm NOT IN ('paper','cryptosim')
            INNER JOIN accounts a ON a.brokerId=b.brokerId
            WHERE u.managerId=? AND u.managerApproved=1`,
            [managerId],
            true
        );
        /* istanbul ignore next */
        if (getAccounts instanceof Error) return res.status(500).send(getAccounts.message);

        for (const u of users)
            u.accounts = await Promise.all(getAccounts
                .filter(a => a.userId === u.userId)
                .map(async a => {
                    const ret = await getAccountGains(a.accountId);
                    ret.firm = a.firm;
                    ret.brokerAccountId = (a.brokerAccountId.length > 4 ? 'x' : '') + a.brokerAccountId.substr(-4);
                    return ret;
                }));
    }

    users.forEach(u => delete u.userId);
    return res.send(users);
}
