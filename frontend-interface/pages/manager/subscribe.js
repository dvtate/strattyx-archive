const db = require("../../db");
const debug = require("debug")("frontend:manager:subscribe");

module.exports = async (req, res) => {
    const userId = req.session.userId;
    const { code } = req.params;

    const getManager = await db.queryProm('SELECT managerId FROM managers WHERE thirdPartyCode=?', [code]);
    /* istanbul ignore next */
    if (getManager instanceof Error) return res.status(500).send(getManager.message);
    if (!getManager.length) return res.status(400).send("Invalid code");
    const { managerId } = getManager[0];
    debug("User is subscribing to manager %d", managerId);

    const check = await db.queryProm(`UPDATE users SET managerId=?, managerApproved=0 WHERE userId=? AND NOT managerId<=>?`,
        [managerId, userId, managerId]);
    /* istanbul ignore next */
    if (check instanceof Error) return res.status(500).send(check.message);

    return res.send("ok");
}
