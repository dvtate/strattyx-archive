const db = require("../../db");
// const debug = require("debug")("frontend:user")

/**
 * Handles **GET** `/user/accounts`.
 * Provides a list of accounts set up by the user. Masks original brokerage
 * account number.
 *
 * @param {Express.Request} req
 * @param {Express.Response} res
 */
module.exports = async (req, res) => {
    const { firm } = req.params;
    const userId = req.session.userId;

    const accountList = await db.queryProm(`SELECT
            A.accountId,
            CONCAT(IF(LENGTH(A.brokerAccountId)>4,'x',''), RIGHT(A.brokerAccountId, 4)) brokerAccountId,
            B.brokerId,
            B.firm,
            U.simulatorCashBalance cashBalance
        FROM accounts A
        INNER JOIN brokers B ON B.brokerId=A.brokerId
        LEFT JOIN users U ON U.userId=B.userId AND B.firm IN ('paper', 'cryptosim')
        WHERE B.userId=? AND B.firm=IFNULL(?, B.firm) ORDER BY B.firm, A.brokerAccountId`,
        [userId, firm || null], true);
    /* istanbul ignore next */
    if (accountList instanceof Error) return res.status(500).send(accountList.message);

    return res.send(accountList)
}
