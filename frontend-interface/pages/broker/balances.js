const axios = require("./request")
const debug = require("debug")("frontend:broker");
const getBrokerAccount = require("./getBrokerAccount");

/**
 * Handles **GET** `/broker/:firmId/:accountId`. Queries broker-server to get the balances
 * for the specified account.
 *
 * @param {Express.Request}  req
 *      req.params.firmId: The identifier for the firm.
 *      req.params.accountId: StrattyX accountId.
 * @param {Express.Response} res
 */
const balances = async (req, res) => {
    const { firmId, accountId } = req.params
    const userId = req.session.userId;

    const brokerAccountId = await getBrokerAccount(userId, accountId);
    if (!brokerAccountId) return res.status(400).send("Invalid account");

    debug(`GET /users/${userId}/accounts/${firmId}/${encodeURIComponent(brokerAccountId)}`)
    axios.get(`/users/${userId}/accounts/${firmId}/${encodeURIComponent(brokerAccountId)}`)
        .then(broker => res.status(broker.status).send(broker.data))
        .catch(/* istanbul ignore next */ error => res.status(500).send("Broker Service communication error: " + error.toString()))
};

module.exports = balances;
