const db = require("../db");
const request = require("request-promise-native");
const debug = require("debug")("ext:event");
const { strategy_server_url } = require("../globals");

// received an event from an extension, now we trigger
// the strategies that might be interested in that event

module.exports = async (req, res) => {
    const { extensionId } = req.params;

    const getExtension = await db.queryProm('SELECT parameters FROM extensions WHERE extensionId=?', [extensionId]);
    if (getExtension instanceof Error) return res.status(500).send(getExtension.message);
    if (!getExtension.length) return res.status(404).send(`Extension not found: ${extensionId}`);
    const parameters = JSON.parse(getExtension[0].parameters);
    const paths = [];
    const values = [];
    for (const paramName of Object.keys(parameters)) {
        const paramValue = req.body[paramName];
        debug("Matching extension %d with %s=%s", extensionId, paramName, paramValue);
        paths.push(db.escape(`$.${paramName}`));
        values.push(db.escape(paramValue));
    }
    res.send({ message: "success" });

    const jsonSearch = paths.length
        ? ` AND JSON_EXTRACT(arguments, ${paths.join(',')}) = JSON_ARRAY(${values.join(',')})`
        : '';
    const getStrategies = await db.queryProm(
        `SELECT strategyId FROM extensionUsage WHERE extensionId=? ${jsonSearch}`,
        [extensionId]
    );
    if (getStrategies instanceof Error) return;
    debug("Found %d strategies to trigger", getStrategies.length);
    if (!getStrategies.length) return;
    const strategies = getStrategies.map(row => row.strategyId);

    request(`${strategy_server_url}/trigger`,
        { method: "POST", json: { strategies } })
        .catch(e => debug("Strategy server call failed:", e.response || e.message));
};
