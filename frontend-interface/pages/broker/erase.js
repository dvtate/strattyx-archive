const axios = require("./request")
const debug = require("debug")("frontend:broker")

const erase = async (req, res) => {
    const userId = req.session.userId
    const firmId = req.params.firmId

    debug(`DELETE /users/${userId}/accounts/${firmId}`)
    return axios.delete(`/users/${userId}/accounts/${firmId}`, req.body)
        .then(() => res.send("Broker unlinked"))
        .catch(/* istanbul ignore next */ error => res.send({ error: "Broker Service communication error: " + error.toString() }));
}

module.exports = erase;
