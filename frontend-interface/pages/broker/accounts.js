const axios = require("./request");
const db = require("../../db");
const debug = require("debug")("frontend:broker");

/**
 * Handles **GET** `/broker/:firmId`. Queries broker-server to get a list of
 * accounts the user has in that firm.
 *
 * @param {Express.Request}  req
 *      req.params.firmId: The firm identifier (paper, cryptosim, robinhood, etc).
 * @param {Express.Response} res
 */
const accounts = async (req, res) => {
    const { firmId } = req.params;
    const userId = req.session.userId;

    debug(`GET /users/${userId}/accounts/${firmId}`)
    axios.get(`/users/${userId}/accounts/${firmId}`)
        .then(broker => detectBrokerAccounts({ userId, firmId, res, broker }))
        .catch(/* istanbul ignore next */ error =>
            res.status(500).send({ errorMessage: "Broker Service communication error: " + error.toString() }))
}

const detectBrokerAccounts = async ({ userId, firmId, res, broker }) => {
    if (broker.status !== 200 || broker.errorMessage) {
        // we will not attempt to interpret what we got back, if http status
        // is not "ok" or if there is an errorMessage in the response
        const errorMessage = broker.errorMessage || broker.message || "HTTP " + broker.status.toString();
        await db.queryProm(`UPDATE brokers
            SET error=1, errorMessage=?
            WHERE userId=? AND firmId=?`,
            [errorMessage, userId, firmId]);
        return res.status(broker.status).send(broker.data);
    }

    const brokerQuery = await db.queryProm(`SELECT brokerId FROM brokers WHERE userId=? AND firm=?`,
        [userId, firmId]);
    /* istanbul ignore next */
    if (brokerQuery instanceof Error) return res.status(500).send({ errorMessage: brokerQuery.message });
    if (!brokerQuery.length) {
        debug("Attempting list accounts for unknown broker %d/%s", userId, firmId);
        return res.status(400).send({ errorMessage: "No broker created for this firm yet." })
    }
    const brokerId = brokerQuery[0].brokerId

    const accountList = broker.data.accounts;
    if (!accountList || !accountList.filter) {
        debug("Received bad response for list of accounts from broker: %o", broker.data);
        return res.status(broker.status).send(broker.data);
    }
    const oldAccounts = await db.queryProm(`SELECT accountId, brokerAccountId
            FROM accounts WHERE brokerId=?`, [brokerId]);
    const correctList = accountList.filter(a1 => Boolean(a1.brokerAccountId));
    for (const a of correctList) {
        const foundAccount = oldAccounts.find(oa => oa.brokerAccountId === a.brokerAccountId.toString());
        if (foundAccount) {
            a.accountId = foundAccount.accountId;
        } else {
            // not found in the db, time to insert
            debug("New account detected: %s/%s", brokerId, a.brokerAccountId);
            a.accountId = await createAccount(brokerId, a.brokerAccountId);
        }
    }
    if (correctList.length) {
        // only delete accounts if we got a successful response
        for (const { accountId, brokerAccountId } of oldAccounts) {
            if (!accountList.find(a => a.brokerAccountId && a.brokerAccountId.toString() === brokerAccountId)) {
                debug("Account deleted: %s/%d", firmId, brokerAccountId)

                // all strategies will be deactivated (set accountId to 0)
                const updateStrategies = await db.queryProm(
                    `UPDATE strategies SET accountId=0 WHERE accountId=?`,
                    [accountId]);
                /* istanbul ignore next */
                if (updateStrategies.error) return res.status(500).send({ errorMessage: updateStrategies.error.toString() });

                await db.queryProm(`DELETE FROM accounts WHERE accountId=?`, [accountId]);
            }
        }
    }
    // populate fields for frontend
    correctList.forEach(a => {
        a.brokerAccountId = (a.brokerAccountId.length > 4 ? 'x' : '') + a.brokerAccountId.substr(-4);
        a.firm = firmId;
    })
    return res.status(broker.status).send(broker.data)
}

const createAccount = async (brokerId, brokerAccountId) => {
    /* istanbul ignore next */
    if (!brokerId || !brokerAccountId) {
        debug("Can't create account without both brokerId (got %s) and brokerAccountId (got %s)", brokerId, brokerAccountId)
        return
    }
    for (; ;) {
        const accountId = Math.ceil(Math.random() * Number.MAX_SAFE_INTEGER);
        const q = await db.queryProm(`INSERT INTO accounts (accountId, brokerId, brokerAccountId)
            VALUES (?, ?, ?)`, [accountId, brokerId, brokerAccountId]);
        /* istanbul ignore next */
        if (q instanceof Error) {
            if (q.message.match(/Duplicate entry '.+' for key 'PRIMARY'/)) continue;
            return
        }
        return accountId
    }
}

module.exports = { accounts, createAccount, detectBrokerAccounts };
