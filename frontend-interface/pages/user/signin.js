const express = require("express");
const router = express.Router();
const auth = require("../../auth");
const db = require("../../db");
const debug = require("debug")("frontend:signin")

const test = process.env.NODE_ENV !== "production";

/**
 * Handles **POST** `/signin/:email`. Checks user credentials (email and password) and
 * generates a token to be used by the user to authenticate in other endpoints.
 *
 * @param {Express.Request}  req
 *      req.body.password: Plaintext password to compare with database hash.
 *      req.body.admin:    Whether the attempt is to log into the admin dashboard.
 *      req.params.email:  Email address to find user record.
 *      req.query.v:       Version of API to use. Missing or 0 returns text/plain, 1 returns json
 * @param {Express.Response} res
 *
 * @return {string} Session authentication token.
 */
router.post("/:email", async (req, res) => {
    const { password, admin } = req.body
    const { email } = req.params
    const { v } = req.query;

    const getUser = await db.queryProm("SELECT userId, passwordHash, emailValidated FROM users WHERE email=?",
        [email.toLowerCase()], true);
    /* istanbul ignore next */
    if (getUser instanceof Error) return res.status(500).send({ message: getUser.message });
    if (!getUser.length) {
        debug("User not found: %s", email)
        return res.status(401).send("wrong email")
    }

    const { userId, emailValidated, passwordHash } = getUser[0];
    if (!emailValidated && !test) {
        debug("Email not validated");
        return res.status(401).send("email not validated");
    }

    const getRate = await db.queryProm(
        `SELECT SUM(attemptDate>NOW() - interval 5 minute) last5min, COUNT(1) last60min
        FROM loginAttempts WHERE userId=? AND attemptDate>NOW() - interval 60 minute`,
        [userId], true);
    /* istanbul ignore next */
    if (getRate instanceof Error) return res.status(500).send({ message: getRate.message });
    const { last5min, last60min } = getRate[0];
    if (last5min >= 6) {
        debug("429: %d in the last 5 minutes", last5min);
        return res.status(429).send({ message: "Too many login attempts in the last 5 minutes. Please wait a few minutes before trying again." });
    }
    if (last60min >= 12) {
        debug("429: %d in the last 60 minutes", last60min);
        return res.status(429).send({ message: "Too many login attempts in the last hour. Account is locked for about 60 minutes." });
    }

    const checkPasswordHash = auth.getPasswordHash(userId, password);
    if (checkPasswordHash !== passwordHash) {
        debug("Password hash mismatch for user %s", email);
        await db.queryProm('INSERT INTO loginAttempts (userId, attemptIp) VALUES (?, ?)', [userId, req.ip], false);
        return res.status(401).send({ message: "wrong email/password" })
    }

    if (admin) {
        const getPermissions = await db.queryProm(
            `SELECT 1 FROM admins WHERE userId=?`,
            [userId], true);
        /* istanbul ignore next */
        if (getPermissions instanceof Error) return res.status(500).send({ message: getPermissions.message });
        if (!getPermissions.length) return res.sendStatus(403);
    }

    await db.queryProm('UPDATE users SET lastLoginDate=NOW() WHERE userId=?', [userId], false);

    try {
        const authToken = await auth.generateToken(userId);
        if (!v) return res.send(authToken);
        const refreshToken = await auth.generateRefreshToken(userId);
        res.send({
            authToken,
            refreshToken,
        });
    } catch (e /* istanbul ignore next */) {
        debug("signin: error: ", e.message);
        res.status(500).send({ message: e.message });
    }
});

router.post("/v2/:email", async (req, res) => {
    const { password, admin } = req.body
    const { email } = req.params
    const { v } = req.query;

    const getUser = await db.queryProm("SELECT userId, passwordHash, emailValidated FROM users WHERE email=?",
        [email.toLowerCase()], true);
    /* istanbul ignore next */
    if (getUser instanceof Error) return res.status(500).send({ message: getUser.message });
    if (!getUser.length) {
        debug("User not found: %s", email)
        return res.status(401).send("wrong email")
    }

    const { userId, emailValidated, passwordHash } = getUser[0];
    if (!emailValidated && !test) {
        debug("Email not validated");
        return res.status(401).send("email not validated");
    }

    const getRate = await db.queryProm(
        `SELECT SUM(attemptDate>NOW() - interval 5 minute) last5min, COUNT(1) last60min
        FROM loginAttempts WHERE userId=? AND attemptDate>NOW() - interval 60 minute`,
        [userId], true);
    /* istanbul ignore next */
    if (getRate instanceof Error) return res.status(500).send({ message: getRate.message });
    const { last5min, last60min } = getRate[0];
    if (last5min >= 6) {
        debug("429: %d in the last 5 minutes", last5min);
        return res.status(429).send({ message: "Too many login attempts in the last 5 minutes. Please wait a few minutes before trying again." });
    }
    if (last60min >= 12) {
        debug("429: %d in the last 60 minutes", last60min);
        return res.status(429).send({ message: "Too many login attempts in the last hour. Account is locked for about 60 minutes." });
    }

    const checkPasswordHash = auth.getPasswordHash(userId, password);
    if (checkPasswordHash !== passwordHash) {
        debug("Password hash mismatch for user %s", email);
        await db.queryProm('INSERT INTO loginAttempts (userId, attemptIp) VALUES (?, ?)', [userId, req.ip], false);
        return res.status(401).send({ message: "wrong email/password" })
    }

    if (admin) {
        const getPermissions = await db.queryProm(
            `SELECT 1 FROM admins WHERE userId=?`,
            [userId], true);
        /* istanbul ignore next */
        if (getPermissions instanceof Error) return res.status(500).send({ message: getPermissions.message });
        if (!getPermissions.length) return res.sendStatus(403);
    }

    await db.queryProm('UPDATE users SET lastLoginDate=NOW() WHERE userId=?', [userId], false);

    try {
        const authToken = await auth.generateToken(userId);
        if (!v) return res.send(authToken);
        const refreshToken = await auth.generateRefreshToken(userId);
        res.send({
            authToken,
            refreshToken,
        });
    } catch (e /* istanbul ignore next */) {
        debug("signin: error: ", e.message);
        res.status(500).send({ message: e.message });
    }
});

/**
 * Handles **POST** `/signin/token/refresh`. Obtains a new auth token using the refresh token.
 *
 * @param {Express.Request}  req
 * @param {Express.Response} res
 *
 * @return {string} Session authentication token.
 */
router.post("/token/refresh", async (req, res) => {
    let token = req.get("Authorization");
    if (!token) return res.status(401).send("missing refresh token");

    /* istanbul ignore else */
    if (token.startsWith("Bearer ") || token.startsWith("bearer "))
        token = token.substr(7);

    const getUser = await db.queryProm(
        "SELECT userId FROM refreshTokens WHERE refreshToken=? AND refreshTokenExpiration>NOW()",
        [token], true);
    /* istanbul ignore next */
    if (getUser instanceof Error) return res.status(500).send(getUser.message);
    if (!getUser.length) return res.status(401).send("invalid or expired refresh token");

    const { userId } = getUser[0];

    // force expiration of this refresh token in 5 minutes (just in case we have a network failure and the client
    // needs to request a refresh again immediately)
    const checkExpire = await db.queryProm(
        "UPDATE refreshTokens SET refreshTokenExpiration = NOW() + interval 5 minute WHERE refreshToken=?",
        [token]);
    /* istanbul ignore next */
    if (checkExpire instanceof Error) return res.status(500).send(checkExpire.message);

    await db.queryProm('UPDATE users SET lastLoginDate=NOW() WHERE userId=?', [userId], false);

    try {
        const authToken = await auth.generateToken(userId); // new access token
        const refreshToken = await auth.generateRefreshToken(userId); // new refresh token
        res.send({ authToken, refreshToken });
    } catch (e /* istanbul ignore next */) {
        debug("refresh: error: %s", e.message);
        res.status(500).send(e.message);
    }
});


/**
 * Handles **GET** `/signin/token/:email`. Renews a session authentication token for 2 more hours.
 *
 * @param {Express.Request}  req
 * @param {Express.Response} res
 *
 * @return {string} Session authentication token.
 */
router.get("/token/:email", async (req, res) => {
    let token = req.get("Authorization");
    if (!token)
        return res.status(401).send("missing token");
    if (!req.params.email)
        return res.status(401).send("missing email");

    /* istanbul ignore else */
    if (token.startsWith("Bearer ") || token.startsWith("bearer "))
        token = token.substr(7);

    const user = await db.queryProm("SELECT userId FROM users WHERE email=?",
        [decodeURIComponent(req.params.email)], true);

    if (!user[0])
        return res.status(401).send("invalid email");

    const q = await db.queryProm(
        `UPDATE authTokens SET authTokenExpiration=NOW() + INTERVAL 2 HOUR
        WHERE authToken=? AND userId=?`, // AND authTokenExpiration > NOW() - INTERVAL 2 HOUR`,
        [token, user[0].userId]);

    if (!q.affectedRows)
        return res.status(401).send("invalid token");

    await db.queryProm('UPDATE users SET lastLoginDate=NOW() WHERE userId=?', [user[0].userId], false);

    /* TODO: this is what we should do but need to change frontend
    auth.generateToken(user.userId)
    .then(token => res.send(token))
    .catch(e /* istanbul ignore next * / => {
        debug(e);
        res.status(500).send(e.message);
    });
    */
});

module.exports = router;
