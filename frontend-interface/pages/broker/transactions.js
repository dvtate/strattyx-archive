const axios = require("./request");
const getBrokerAccount = require("./getBrokerAccount");
const debug = require("debug")("frontend:broker");

const positions = async (req, res) => {
    const userId = req.session.userId;
    const { firmId, accountId, transactionId } = req.params;
    const brokerAccountId = await getBrokerAccount(userId, accountId);
    if (!brokerAccountId) return res.status(400).send(`Account not found: ${accountId}`);

    debug(`GET /users/${userId}/accounts/${firmId}/${brokerAccountId}/transactions/${transactionId}`)
    axios.get(`/users/${userId}/accounts/${firmId}/${brokerAccountId}/transactions/${transactionId}`)
        .then(broker => res.status(broker.status).send(broker.data))
        .catch(/* istanbul ignore next */ error => res.status(500).send("Broker Service communication error: " + error.toString()))
}

module.exports = positions;