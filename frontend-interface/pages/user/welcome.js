const fs = require("fs");
const nodemailer = require("nodemailer");
const debug = require("debug")("frontend:welcome");
const db = require("../../db");
const globals = require("../../globals");
const { smtp_server, smtp_user, smtp_password } = globals;
const validateEmailText = fs.readFileSync("emails/signup/signup.txt", { encoding: "utf8" });
const validateEmailHtml = fs.readFileSync("emails/signup/signup.html", { encoding: "utf8" });

const welcome = async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).send({ errorMessage: "Invalid request: missing email" });

    const getCode = await db.queryProm(`SELECT emailValidated, emailValidationCode
        FROM users WHERE email=?`, [email]);
    /* istanbul ignore next */
    if (getCode instanceof Error) return res.status(500).send(getCode.message);
    if (!getCode.length) return res.send({ message: "Email address not found" });

    const { emailValidated, emailValidationCode } = getCode[0];
    if (emailValidated) return res.send({ message: "Email address already validated, you're good to go!" })
    const check = await sendWelcomeMessage(email, emailValidationCode);
    debug("Welcome message result: %o", check);
    res.send({ message: "Verification message sent" });
}

const sendWelcomeMessage = (email, emailValidationCode) => {
    try {
        const encodedEmail = encodeURIComponent(email);
        const text = validateEmailText
            .replace(/{{code}}/g, emailValidationCode.toString())
            .replace(/{{email}}/g, encodedEmail);
        const html = validateEmailHtml
            .replace(/{{code}}/g, emailValidationCode.toString())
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
        const to = globals.env != "production" ? "success@simulator.amazonses.com" : email;
        return transporter.sendMail({
            from: '"StrattyX" <strattyx@strattyx.work>',
            to,
            subject: "Please confirm your email address",
            text,
            html
        }).then(info => {
            /* istanbul ignore next */
            if (!info.accepted || !info.accepted.find(a => a === to)) {
                debug(info);
                // ignore error for now
                // return res.status(500).send({ info })
            }
            return info;
        }).catch(/* istanbul ignore next */ e => e)
    } catch (e) /* istanbul ignore next */ {
        debug(e);
        // ignore error for now
        // return res.status(500).send(e.message)
        return e;
    }
}

module.exports = { welcome, sendWelcomeMessage };