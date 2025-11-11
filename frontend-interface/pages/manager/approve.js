const db = require("../../db");
const debug = require("debug")("frontend:manager:subscribe");

module.exports = async (req, res) => {
    const managerId = req.session.managerId;
    const { email } = req.params;

    debug("Manager %d approved subscription of user %s", managerId, email);

    const check = await db.queryProm(
        `UPDATE users SET managerApproved=1 WHERE email=? AND managerId=?`,
        [email, managerId]);
    /* istanbul ignore next */
    if (check instanceof Error) return res.status(500).send(check.message);
    if (!check.affectedRows) return res.status(404).send("No user found");
    if (!check.changedRows) return res.status(202).send("ok");

    return res.send("ok");
}
