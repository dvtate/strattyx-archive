const db = require("../../db");
const nodemailer = require("nodemailer");
const firebase = require("firebase-admin");
const debug = require("debug")("frontend:notify");
const { smtp_server, smtp_user, smtp_password } = require("../../globals");
const fs = require('fs');
const emailText = fs.readFileSync("emails/notification/notif.txt", { encoding: "utf8" });
const emailHtml = fs.readFileSync("emails/notification/notif.html", { encoding: "utf8" });
const test = process.env.NODE_ENV !== "production";
const notifs = require("./notifications");


firebase.initializeApp({
    credential: firebase.credential.cert(
        require("../../strattyx-9a8fb-firebase-adminsdk-v4tgg-ac3bf8fa27.json")
    ),
    messagingSenderId: "848406082609"
});

/**
 * Handles **POST** `/notify`. Sends an email message to a user. Noop if user opted out
 * of email notifications. Only accepts requests from the local net (ipv4 or ipv4 with
 * ipv6 notation) or loopback addresses (ipv4 or ipv6).
 *
 * @param {Express.Request}  req
 *      req.body.userId:  StrattyX user id.
 *      req.body.message: Plaintext notification copy.
 *      req.body.title:   Short text to go as the subject of the email.
 * @param {Express.Response} res
 *
 * @return {string} Result message.
 */
const notify = async (req, res) => {
    const { userId, title, message, data } = req.body;

    if (!req.ip.match(/^(::ffff:)?(127\.|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/)
        && req.ip !== "[::1]") {
        debug("Request from invalid source: %s", req.ip);
        return res.status(401).send("unauthorized");
    }

    /*
    body:
    {
        title: "Strategy Triggered",
        message: "Your strategy triggered and we purchased for you! :D",
        userId: 23421433241243
    }
    */

    const getUser = await db.queryProm("SELECT * FROM users WHERE userId=?",
        [userId], true);

    /* istanbul ignore next */
    if (getUser instanceof Error) {
        debug("couldn't find user");
        return res.status(500).send(getUser.message);
    }

    const user = getUser[0];
    if (!user) {
        debug("couldn't find user: %s", userId);
        return res.send("ok");
    }

    if (!title && !message)
        return res.status(400).send("missing title & message");

    notifs.add(userId, title || "untitled", message || "no body");

    let errors = []
    if (!user.noEmailNotifs && user.emailValidated) {
        const error = await sendEmailNotif(user, title, message);
        if (error)
            errors.push(error);
    }

    const pushErrors = await sendPushNotif(user.userId, title, message, data);
    if (pushErrors.length)
        errors = errors.concat(pushErrors);

    /* istanbul ignore next */
    if (errors.length) {
        debug(errors);
        return res.status(500).send(errors);
    }

    return res.send('ok');
}

const sendEmailNotif = async (user, subject, message) => {
    try {
        const transporter = nodemailer.createTransport({
            host: smtp_server,
            port: 465,
            secure: true,
            auth: {
                user: smtp_user,
                pass: smtp_password
            }
        });

        const token = encodeURIComponent(user.email);

        let html = emailHtml.replace("{{message}}", message)
            .replace("{{email}}", token).replace(/\n/g, "<br/>");
        let text = emailText.replace("{{message}}", message)
            .replace("{{email}}", token);

        await transporter.sendMail({
            from: '"StrattyX" <strattyx@strattyx.work>',
            to: test ? "success@simulator.amazonses.com" : user.email,
            subject,
            text, html
        });
    } catch (e) /* istanbul ignore next */ {
        debug(e);
        return e
    }
    return
}

const sendPushNotif = async (userId, title, body, data) => {
    const devices = await db.queryProm("SELECT deviceToken FROM devices WHERE userId=?",
        [userId], true);
    /* istanbul ignore next */
    if (devices instanceof Error) return [devices];
    if (!devices.length) return [];

    const messaging = firebase.messaging();
    const notification = { title, body };

    const receipts = devices
        .map(d => d.deviceToken)
        .map(async token => {
            debug("Sending push notification to %s", token);
            const message = {
                token,
                notification,
                data,
                // android: {
                //     ttl: 1000 * 60 * 60 * 24,
                //     notification: {
                //         // click_action: "STRATEGY_TRIGGER",
                //         // strategy_id: "823748395693245",
                //     }
                // },
                // apns: {
                //     sound: "default",
                //     vibrate: true
                // },
                // webpush: {
                //     headers: {
                //         TTL: "86400"
                //     }
                // }
            };

            try {
                const receipt = await messaging.send(message);
                debug("Push notification sent: %s", receipt);
                return receipt
            } catch (e) /* istanbul ignore next */ {
                debug(e);
                return e;
            }
        });
    return (await Promise.all(receipts)).filter(receipt => receipt instanceof Error)
}

module.exports = { notify, sendEmailNotif, sendPushNotif };
