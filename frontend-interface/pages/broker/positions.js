const axios = require("./request")
const debug = require("debug")("frontend:broker")
const getBrokerAccount = require("./getBrokerAccount");

const positions = async (req, res) => {
    const userId = req.session.userId
    const { firmId, accountId } = req.params;

    const brokerAccountId = await getBrokerAccount(userId, accountId);
    if (!brokerAccountId) return res.status(400).send("Invalid account");

    debug(`GET /users/${userId}/accounts/${firmId}/${brokerAccountId}/positions`)
    axios.get(`/users/${userId}/accounts/${firmId}/${brokerAccountId}/positions`)
        .then(broker => res.status(broker.status).send(broker.data))
        .catch(/* istanbul ignore next */ error => res.status(500).send("Broker Service communication error: " + error.toString()))
}

module.exports = positions;
