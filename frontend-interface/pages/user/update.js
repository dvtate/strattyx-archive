const debug = require("debug")("frontend:user");
const db = require("../../db");

module.exports = async (req, res) => {
    const userId = req.session.userId;
    const { username, firstName, lastName, allowDayTrading } = req.body;

    /* istanbul ignore next */
    if (!firstName) return res.status(400).send("Missing firstName");
    /* istanbul ignore next */
    if (!lastName) return res.status(400).send("Missing lastName");
    /* istanbul ignore next */
    if (!username) return res.status(400).send("Missing username");
    if (username.length > 40) return res.status(400).send("Username has a limit of 40 characters");

    const dupUsername = await db.queryProm(`SELECT userId FROM users WHERE username=?`, [username], true);
    /* istanbul ignore next */
    if (dupUsername instanceof Error) return res.status(500).send(dupUsername.message);
    if (dupUsername.length && dupUsername[0].userId !== userId) {
        return res.status(400).send(`Username ${username} is taken.`)
    }

    const q = await db.queryProm(`UPDATE users
        SET firstName=?, lastName=?, username=?, allowDayTrading=?
        WHERE userId=?`,
        [firstName, lastName, username, Number(Boolean(allowDayTrading)), userId]);
    /* istanbul ignore next */
    if (q instanceof Error) return res.status(500).send(q.message);
    /* istanbul ignore next */
    if (!q.affectedRows) {
        debug(q)
        return res.status(500).send("Profile not updated. Please try again later.")
    }

    res.send("Profile updated.")
}
