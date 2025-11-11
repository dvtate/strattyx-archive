const debug = require("debug")("frontend:user");
const db = require("../../db");
const { authUserSafe } = require("../../auth");
const { deleteUser } = require("./delete");
const { env } = require("../../globals");

/* istanbul ignore next */
/**
 * Method used in test scripts to clean up database after test suites are run.
 * Cannot be used in production.
 *
 * @param {Express.Request}  req
 * @param {Express.Response} res
 */
module.exports = async (req, res) => {
    if (env === "production") {
        debug("Deleting a user cannot be used in the production environment");
        return res.status(400).send("Permission denied")
    }
    let userId;
    if (req.params.userId) {
        userId = req.params.userId
        if (userId === "all") {
            const users = await db.queryProm(`SELECT userId FROM users WHERE
                email LIKE '%@test.com' OR lastName LIKE 'Test%' OR firstName LIKE 'Test%' OR username LIKE 'test%'`, []);
            if (users instanceof Error) {
                return res.status(500).send({ message: users.message });
            }
            const allRows = await Promise.all(users.map(u => deleteUser(u.userId)));
            let errors = 0;
            const rowCount = allRows.reduce((p, n) => {
                if (n instanceof Error) { errors++; return p } else { return p + n }
            }, 0);
            return res.send(`Deleted ${users.length} users, ${rowCount} rows, ${errors} errors.`);
        }
    } else {
        const user = await authUserSafe(req.get("Authorization"));
        if (user.error) {
            return res.status(400).send(user.error)
        }
        userId = user.userId;
    }

    const rows = await deleteUser(userId);
    if (rows instanceof Error)
        return res.status(500).send(rows.message);
    res.send(`User terminated (${rows} records deleted).`);
};
