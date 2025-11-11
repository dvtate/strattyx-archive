const axios = require("./request");
const debug = require("debug")("frontend:broker");
const getBrokerAccount = require("./getBrokerAccount");

const trade = async (req, res) => {
    const { firmId, accountId } = req.params
    const userId = req.session.userId;

    const brokerAccountId = await getBrokerAccount(userId, accountId);
    if (!brokerAccountId) return res.status(400).send("Invalid account");

    debug(`POST /users/${userId}/accounts/${firmId}/${brokerAccountId}/trade: %O`, req.body)
    axios.post(`/users/${userId}/accounts/${firmId}/${brokerAccountId}/trade`, req.body)
        .then(broker => res.status(broker.status).send(broker.data))
        .catch(/* istanbul ignore next */ error => res.status(500).send("Broker Service communication error: " + error.toString()))
}

module.exports = trade;
