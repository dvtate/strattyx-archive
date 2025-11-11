const db = require("../../db");
const debug = require("debug")("frontend:user")
const mysql = require('mysql');

module.exports = async (req, res) => {
    const userId = req.session.userId;

    const brokerList = await db.queryProm("SELECT brokerId, firm FROM brokers WHERE userId=? ORDER BY firm",
        [userId], true);
    /* istanbul ignore next */
    if (brokerList instanceof Error) return res.status(500).send(brokerList.message);

    debug("List of brokers for %d: %o", userId, brokerList);
    /* istanbul ignore next */
    if (!brokerList.length) {
        // no need to waste computations if user has no broker
        return res.send([])
    }

    const brokerIds = brokerList.map(b => mysql.escape(b.brokerId)).join(",");
    let accounts = await db.queryProm(`SELECT brokerId, accountId,
            CONCAT(IF(LENGTH(brokerAccountId)>4,'x',''), RIGHT(brokerAccountId, 4)) brokerAccountId
        FROM accounts
        WHERE brokerId IN (${brokerIds})`, [], true);
    /* istanbul ignore next */
    if (accounts instanceof Error) {
        debug(accounts);
        accounts = []
    }
    debug("List of accounts for the brokers: %O", accounts);

    return res.send(brokerList.map(broker => {
        broker.accounts = accounts
            .filter(a => a.brokerId === broker.brokerId)
            .map(a => ({ accountId: a.accountId, brokerAccountId: a.brokerAccountId }));
        return broker
    }))
}
