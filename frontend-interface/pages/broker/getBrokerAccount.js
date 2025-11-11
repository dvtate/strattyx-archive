const db = require("../../db");

/**
 * Helper function to return the brokerage firm's account number for the user.
 *
 * @param {number} userId       StrattyX userId.
 * @param {number} accountId    StrattyX accountId.
 *
 * @return {string} The brokerAccountId identifying the account at the firm.
 */
module.exports = async (userId, accountId) => {
    const query = await db.queryProm(`SELECT A.brokerAccountId
        FROM accounts A INNER JOIN brokers B ON B.brokerId=A.brokerId
        WHERE B.userId=? AND A.accountId=?`,
        [userId, accountId], true);
    /* istanbul ignore next */
    if (query instanceof Error) return;
    if (!query.length) return;
    return query[0].brokerAccountId
}
