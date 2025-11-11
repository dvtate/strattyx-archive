const axios = require("./request");
const querystring = require("querystring");
const { authUserSafe } = require("../../auth");
const { detectBrokerAccounts } = require("../broker/accounts");
const debug = require("debug")("frontend:broker");


const oauth = async (req, res) => {
    const { firmId } = req.params;
    const qsPos = req.url.indexOf('?');
    let qs = qsPos > 0
        ? req.url.substr(qsPos)
        : '?';

    const query = querystring.parse(qs);
    if (query.userId) { // someone is trying to inject credentials
        qs = '?'; // this might make the flow fail, but since it's a malicious request, who cares
    }
    let userId;
    if (req.get("Authorization")) {
        const user = await authUserSafe(req.get("Authorization"));
        if (!user.error) {
            userId = user.userId;
            qs += `&userId=${userId}`;

            /* Disabled until we're approved for in app purchases
            const enabledFirms = await enabledFirmsForUser(userId);
            if (!enabledFirms.includes(firmId))
                return res.status(400).send("firm not enabled for user");

            */
        }
    }

    debug(`${req.method} /oauth/${firmId + qs}: body.length=%d`, JSON.stringify(req.body).length);

    axios.request(
        {
            method: req.method,
            url: `/oauth/${firmId + qs}`,
            data: req.body,
            headers: { "content-type": req.get("Content-Type") },
            maxRedirects: 0,
        })
        .then(broker => {
            debug("Broker replied: %O", broker.data);
            if (broker.data && broker.data.accounts) {
                return detectBrokerAccounts({ userId, firmId, res, broker });
            }
            if (broker.data && broker.data.redirect) {
                return res.redirect(broker.data.redirect);
            }
            res.status(broker.status).send(broker.data)
        })
        .catch(/* istanbul ignore next */ error => res.status(500).send("Broker Service communication error: " + error.toString()))
}

module.exports = oauth;
