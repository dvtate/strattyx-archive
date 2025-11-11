const debug = require("debug")("frontend:user");
const db = require("../../db");
const { authUserSafe } = require("../../auth");

/**
 * Handles **GET** `/user/validate?email=:email&code=:code`. Marks the email address
 * of the user as valid.
 *
 * @param {Express.Request}  req
 *      req.query.email: Optional. The email of the user. If missing, session token
 *                       must be provided.
 *      req.query.code:  Email confirmation code (6-digit numeric).
 * @param {Express.Response} res
 *
 * @return {string} Response message.
 */
const validate = async (req, res) => {
    const { email, code } = req.query;
    const token = req.get("Authorization");

    /* istanbul ignore next */
    if (!code)
        return res.status(400).send("Missing code field");
    /* istanbul ignore next */
    if (!email && !token)
        return res.status(400).send("Missing Authorization header");

    let userId;
    let emailValidationCode;
    if (email) { // let's find the user by their email
        const getUser = await db.queryProm(`SELECT userId, emailValidationCode
            FROM users WHERE email=?`, [email.toLowerCase()], true);
        /* istanbul ignore next */
        if (getUser instanceof Error)
            return res.status(500).send(getUser.message);
        if (!getUser.length) {
            debug("Email not found: %s", email);
            return res.status(400).send("Email not found");
        }

        userId = getUser[0].userId;
        emailValidationCode = getUser[0].emailValidationCode;
        
    } else { // we are changing the password of an authenticated user
        const user = await authUserSafe(token);
        /* istanbul ignore next */
        if (user.error)
            return res.status(400).send(user.error)
        userId = user.userId;

        const getUser = await db.queryProm(`SELECT emailValidationCode
            FROM users WHERE userId=?`, [userId], true);
        /* istanbul ignore next */
        if (getUser instanceof Error)
            return res.status(500).send(getUser.message);
        /* istanbul ignore next */
        if (!getUser.length) {
            debug("Authentication worked but user %d not in database?", userId);
            return res.status(500).send("Database inconsistency");
        }
        emailValidationCode = getUser[0].emailValidationCode;
    }

    if (+code !== +emailValidationCode) {
        debug("Invalid code: received %s expected %s", code, emailValidationCode);
        return res.send("Invalid validation code");
    }

    const q = await db.queryProm(`UPDATE users
        SET emailValidated=1 WHERE userId=?`, [userId]);

    /* istanbul ignore next */
    if (q instanceof Error)
        return res.status(500).send(q.message);

    /* istanbul ignore next */
    if (!q.affectedRows) {
        debug(q);
        return res.status(500).send("Email not validated.");
    }
    res.redirect("/static/email_verified.html");
};

module.exports = validate;
