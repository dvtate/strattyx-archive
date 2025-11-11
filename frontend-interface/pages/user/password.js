const fs = require("fs")
const nodemailer = require("nodemailer");
const debug = require("debug")("frontend:user");
const db = require("../../db");

const { getPasswordHash, authUserSafe } = require("../../auth");
const { smtp_server, smtp_user, smtp_password } = require("../../globals");
const test = process.env.NODE_ENV !== "production";

const resetEmailText = fs.readFileSync("emails/password/reset.txt", { encoding: "utf8" })
const resetEmailHtml = fs.readFileSync("emails/password/reset.html", { encoding: "utf8" })

const reset = async (req, res) => {
    const email = decodeURIComponent(req.params.email);

    const getUser = await db.queryProm(`SELECT userId, passwordResetCode, passwordResetExpiration<NOW() exp
        FROM users WHERE email=?`,
        [email.toLowerCase()], true);
    /* istanbul ignore next */
    if (getUser instanceof Error) return res.status(500).send(getUser.message);

    if (!getUser.length) return res.status(400).send("Email not found");

    const { userId, passwordResetCode, exp } = getUser[0];

    // We will not send another email if one was sent in the last 24 hours
    if (passwordResetCode && !exp) {
        return res.send("Message already sent. Another message can be requested 24 hours after the previous request.")
    }

    const code = Math.floor(Math.random() * 900000 + 100000);

    try {
        const encodedEmail = encodeURIComponent(email);
        const text = resetEmailText
            .replace(/{{code}}/g, code.toString())
            .replace(/{{email}}/g, encodedEmail);
        const html = resetEmailHtml
            .replace(/{{code}}/g, code.toString())
            .replace(/{{email}}/g, encodedEmail);

        const transporter = nodemailer.createTransport({
            host: smtp_server,
            port: 465,
            secure: true,
            auth: {
                user: smtp_user,
                pass: smtp_password
            }
        });
        const to = test ? "success@simulator.amazonses.com" : email;
        const info = await transporter.sendMail({
            from: '"StrattyX" <strattyx@strattyx.work>',
            to,
            subject: "Password reset request",
            text,
            html
        });
        /* istanbul ignore next */
        if (!info.accepted || !info.accepted.find(a => a === to)) {
            debug(info);
            // ignore error for now
            // return res.status(500).send({ info })
        }
    } catch (e) /* istanbul ignore next */ {
        debug(e);
        // ignore error for now
        // return res.status(500).send(e.message)
    }

    const q = await db.queryProm(`UPDATE users SET passwordResetCode=?, passwordResetExpiration=NOW() + interval 24 hour
        WHERE userId=?`, [code, userId]);
    /* istanbul ignore next */
    if (q instanceof Error) return res.status(500).send(q.message);

    res.send("Message sent.");
};

const change = async (req, res) => {
    const email = decodeURIComponent(req.params.email);
    const { code, newPassword } = req.body;
    const token = req.get("Authorization");

    let userId;
    if (!token) { // we are resetting a password
        if (!code) {
            return res.status(400).send("Missing code field");
        }
        const getUser = await db.queryProm(`SELECT userId, passwordResetCode, passwordResetExpiration<NOW() exp
        FROM users WHERE email=?`,
            [email.toLowerCase()], true);
        /* istanbul ignore next */
        if (getUser instanceof Error) return res.status(500).send(getUser.message);

        if (!getUser.length) {
            debug("Email not found: %s", email);
            return res.status(400).send("Email not found");
        }

        const { passwordResetCode, exp } = getUser[0];
        userId = getUser[0].userId;
        if (exp) {
            debug("Code expired for user %s", email);
            return res.status(400).send("Password reset code expired")
        }

        if (+code !== +passwordResetCode) {
            debug("Invalid code: received %s expected %s", code, passwordResetCode);
            return res.status(400).send("Invalid reset code")
        }
    } else { // we are changing the password of an authenticated user
        const user = await authUserSafe(token);
        if (user.error) {
            return res.status(400).send(user.error)
        }
        userId = user.userId;
    }

    const passwordHash = getPasswordHash(userId, newPassword);

    const q = await db.queryProm(`UPDATE users
        SET passwordHash=?, passwordResetCode=NULL, passwordResetExpiration=NOW(), emailValidated=1
        WHERE userId=?`, [ passwordHash, userId ]);

    /* istanbul ignore next */
    if (q instanceof Error)
        return res.status(500).send(q.message);

    /* istanbul ignore next */
    if (!q.affectedRows) {
        debug(q);
        return res.status(500).send("Password not changed.");
    }

    // Password changed. Let's invalidate all previous auth tokens for this user
    const tokenStr = token
        ? token.startsWith("Bearer ")
            ? token.substr(7)
            : token
        : "";

    const delTokens = await db.queryProm('DELETE FROM authTokens WHERE userId=? AND authToken<>?',
        [userId, tokenStr]);

    const delDevices = await db.queryProm("DELETE FROM devices WHERE userId=?", [ userId ]);

    /* istanbul ignore next */
    if (delTokens instanceof Error)
        return res.status(500).send(delTokens.message);
    if (delDevices instanceof Error)
        return res.status(500).send(delDevices.message);

    res.send("Password changed.");
};

const check = async (req, res) => {
    const email = decodeURIComponent(req.params.email);
    const { code } = req.query;

    if (!code) {
        return res.status(400).send("Missing code field");
    }
    const getUser = await db.queryProm(`SELECT passwordResetCode, passwordResetExpiration<NOW() exp
        FROM users WHERE email=?`,
        [email.toLowerCase()], true);
    /* istanbul ignore next */
    if (getUser instanceof Error) return res.status(500).send(getUser.message);

    if (!getUser.length) {
        debug("Email not found: %s", email);
        return res.status(400).send("Invalid email or code");
    }

    const { passwordResetCode, exp } = getUser[0];
    if (exp) {
        debug("Code expired for user %s", email);
        return res.send("Invalid email or code")
    }

    if (+code !== +passwordResetCode) {
        debug("Invalid code: received %s expected %s", code, passwordResetCode);
        return res.send("Invalid email or code")
    }

    return res.send("Code valid");
}

module.exports = { reset, change, check };
