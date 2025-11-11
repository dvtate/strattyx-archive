const db = require("../../db");
// const validator = require("validator");
const express = require("express");
const axios = require("../broker/request");
const router = express.Router();
const auth = require("../../auth");
const debug = require("debug")("frontend:signup");
const { createAccount } = require("../broker/accounts");
const { sendWelcomeMessage } = require("./welcome");
const test = process.env.NODE_ENV !== "production";


/**
 * Handles **POST** `/signup`. Creates a user account. Validates input, inserts records
 * into the database, sends welcome email to user, create broker simulator accounts.
 * Returns a token for the user to authenticate in other endpoints.
 *
 * @param {Express.Request}  req
 *      req.body.firstName: First name the user provided.
 *      req.body.lastName:  Last name the user provided.
 *      req.body.username:  Username chosen by the user for the strategy marketplace.
 *      req.body.email:     Email address for the user.
 *      req.body.password:  Password chosen by the user.
 *      req.body.surveyResults: JSON object with the answers to the signup survey.
 *      req.query.test:     Set to 1 to enable token retrieval (dev env only)
 * @param {Express.Response} res
 *
 * @returns {string} Session authentication token.
 */
router.post('/', async (req, res) => {
    /* or something like tht
    req.body = {
        firstName: "John Patrick",
        lastName: "Smith",
        username: "jsmith1",
        password: "23rn2jnn3k4n32nfk3j4n32krn3",
        email: "abcd@gmail.com",
        surveyResults: "string"
    }
    */

    const { firstName, lastName, username, email, password } = req.body;

    if (!firstName)
        return res.status(400).send("Missing firstName");
    if (!lastName)
        return res.status(400).send("Missing lastName");
    if (!username)
        return res.status(400).send("Missing username");
    if (username.length > 40)
        return res.status(400).send("Username has a limit of 40 characters");
    if (!email)
        return res.status(400).send("Missing email address");
    if (!password)
        return res.status(400).send("Missing password");
    // TODO: Survey results?

    // check data validity
    // if (!validator.isEmail("" + email)) {
    //     debug("Email is not valid: %s", email)
    //     return res.status(400)
    //         .send("invalid email or invalid password hash");
    // }

    let reattemptUserId;
    const dupEmail = await db.queryProm('SELECT userId, emailValidated FROM users WHERE email=?',
        [email.toLowerCase()], true);
    /* istanbul ignore next */
    if (dupEmail instanceof Error) return res.status(500).send(dupEmail.message);
    if (dupEmail.length) {
        if (dupEmail[0].emailValidated) {
            debug("Duplicate email: %s", email);
            return res.status(400).send(`A user with email ${email} is already registered, please log in instead.`)
        }
        reattemptUserId = dupEmail[0].userId;
    }

    const dupUsername = await db.queryProm('SELECT 1 FROM users WHERE username=? AND userId!=IFNULL(?,-1)',
        [username, reattemptUserId], true);
    /* istanbul ignore next */
    if (dupUsername instanceof Error) return res.status(500).send(dupUsername.message);
    if (dupUsername.length) {
        debug("Duplicate username: %s", username);
        return res.status(400).send(`Username ${username} is already taken, please choose a different one.`)
    }

    if (!test || !req.query.test) {
        const getRate = await db.queryProm(
            `SELECT SUM(creationDate > NOW() - interval 60 minute) last60min, COUNT(1) last24h
        FROM users
        WHERE creationIp=? AND creationDate > NOW() - interval 24 hour`, req.ip, true);
        if (getRate instanceof Error) return res.status(500).send(getRate.message);
        const [{ last60min, last24h }] = getRate;
        if (last60min >= 30 || last24h >= 100) {
            debug("429: last 60 minutes = %d, last 24 hours = %d", last60min, last24h);
            return res.status(429).send("Too many users created from the same origin in the last few hours.");
        }
    }

    // add user to db
    const emailValidationCode = Math.floor(Math.random() * 900000 + 100000);
    let userId = reattemptUserId;
    if (!userId)
        for (; ;) {
            // rng unique id
            userId = Math.ceil(Math.random() * Number.MAX_SAFE_INTEGER);
            const checkExists = await db.queryProm('SELECT 1 FROM users WHERE userId=?', [userId]);
            /* istanbul ignore next */
            if (checkExists instanceof Error) return res.status(500).send(checkExists.message);
            /* istanbul ignore else */
            if (!checkExists.length) break;
        }

    const passwordHash = auth.getPasswordHash(userId, password);

    // add them to users table
    const result = await db.queryProm(
        `INSERT INTO users (userId, firstName, lastName, passwordHash, username, email, enterprise, emailValidationCode, creationIp)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
        ON DUPLICATE KEY UPDATE firstName=?, lastName=?, passwordHash=?, username=?, emailValidationCode=?`,
        [
            // insert
            userId,
            firstName, lastName, passwordHash,
            username, email.toLowerCase(),
            emailValidationCode, req.ip,
            // on duplicate update
            firstName, lastName, passwordHash, username, emailValidationCode
        ])
    /* istanbul ignore next */
    if (result instanceof Error) return res.status(500).send(result.message);

    // send verification email (don't block)
    sendWelcomeMessage(req.body.email, emailValidationCode);

    const simAccounts = await axios.post(`/oauth/newuser`, { userId })
        .then(resp => resp.data)
        .catch(/* istanbul ignore next */ error => {
            debug("Broker Service communication error:", error.toString());
            res.status(500).send("Broker Service communication error: " + error.toString())
            return
        });
    if (!simAccounts) return;
    await createAccount(simAccounts.paperBrokerId, simAccounts.paperBrokerAccountId);
    await createAccount(simAccounts.cryptosimBrokerId, simAccounts.cryptosimBrokerAccountId);

    if (test && req.query.test) { // we're inside a test run, so we will return a token for now
        // sign user in and send their auth token
        return auth.generateToken(userId)
            .then(token => res.send(token))
            .catch(/* istanbul ignore next */ e => {
                debug(e);
                res.status(500).send(e.message);
            });
    } else {
        // user will have to confirm email before being logged in, so no token is sent
        return res.send("success");
    }
});

module.exports = router;
