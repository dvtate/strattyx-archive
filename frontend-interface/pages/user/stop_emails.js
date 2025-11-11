const debug = require("debug")("frontend:stop_emails");
const db = require("../../db");

const successMessage = "You have successfully unsubscribed from email notifications!";

/**
 * Handles **GET** `/user/stop-emails?email=:email`. Flags the user as optout.
 *
 * @param {Express.Request}  req
 *      req.param.email: Email address to find user record.
 * @param {Express.Response} res
 *
 * @return {string} Result message.
 */
module.exports = async (req, res) => {
    const getUser = await db.queryProm(
        "SELECT userId, noEmailNotifs FROM users WHERE email=?",
        [ decodeURIComponent(req.query.email) ], true);

    /* istanbul ignore next */
    if (getUser instanceof Error)
        return res.status(500).send(getUser.message);

    if (getUser.length === 0)
        return res.status(401).send("Invalid e-mail address");

    const { userId, noEmailNotifs } = getUser[0];
    if (noEmailNotifs)
        return res.send(successMessage);

    const updateUser = await db.queryProm("UPDATE users SET noEmailNotifs=1 WHERE userId=?", [userId]);
    /* istanbul ignore next */
    if (updateUser instanceof Error)
        return res.status(500).send(updateUser.message);

    debug("user %s opted out of email notifications", req.query.email);
    res.send(successMessage);
};
