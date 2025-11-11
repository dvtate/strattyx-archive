const db = require("../../db");

/**
 * Handles **POST** `/user/signout`. Deletes auth token.
 * @param {Express.Request}  req
 *      req.body.deciveUuid: Device UUID to clear.
 * @param {Express.Response} res
 */
const signout = async (req, res) => {
    const { deviceUuid } = req.body;
    const authorization = req.get("Authorization");

    const token = authorization.startsWith("Bearer ")
        ? authorization.substr(7)
        /* istanbul ignore next */
        : authorization;

    await db.queryProm(`DELETE FROM authTokens WHERE authToken=?`, [token]);
    if (deviceUuid) {
        await db.queryProm(`DELETE FROM devices WHERE deviceUuid=?`, [deviceUuid]);
    }
    res.send("ok");
}

module.exports = signout;
