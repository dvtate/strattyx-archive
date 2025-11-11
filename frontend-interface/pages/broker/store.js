const axios = require("./request")
const debug = require("debug")("frontend:broker")
const accounts = require("./accounts");

const store = async (req, res) => {
    const userId = req.session.userId
    const firmId = req.params.firmId

    debug(`POST /users/${userId}/accounts/${firmId}`)
    const result = await axios.post(`/users/${userId}/accounts/${firmId}`, req.body)
        .then(broker => broker.data)
        .catch(/* istanbul ignore next */ error =>
            ({ errorMessage: "Broker Service communication error: " + error.toString() })
        )
    if (!result) return res.status(500).send({ errorMessage: "No response from Broker Service" });
    if (result.errorMessage) return res.status(500).send(result);
    if (!result.brokerId) return res.status(500).send({ errorMessage: "Invalid response from Broker Service" });
    return accounts.accounts(req, res); // same params
}

module.exports = store;
