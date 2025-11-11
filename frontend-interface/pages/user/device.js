const db = require("../../db");
const debug = require("debug")("frontend:user:device");

/**
 * Handles **POST** `/user/device`. Saves que device token to the user accounts.
 * @param {Express.Request}  req
 *      req.body.deviceUuid: Device identifier
 *      req.body.deviceToken: Device token to set
 * @param {Express.Response} res
 */
const device = async (req, res) => {
    const { deviceUuid, deviceToken } = req.body;
    const userId = req.session.userId;

    const oldRecord = await db.queryProm(`SELECT deviceToken FROM devices WHERE userId=? AND deviceUuid=?`,
        [userId, deviceUuid], true);
    /* istanbul ignore next */
    if (oldRecord instanceof Error) return res.status(500).send(oldRecord.message);

    if (oldRecord.length && oldRecord[0].deviceToken === deviceToken) return res.send("ok");

    const setToken = await db.queryProm(`REPLACE INTO devices (deviceUuid, deviceToken, userId, storeDate)
        VALUES (?, ?, ?, NOW())`, [deviceUuid, deviceToken, userId]);
    /* istanbul ignore next */
    if (setToken instanceof Error) return res.status(500).send(setToken.message);

    debug("Saving device %s token %s", deviceUuid, deviceToken);
    res.send("ok");
}

module.exports = device;
