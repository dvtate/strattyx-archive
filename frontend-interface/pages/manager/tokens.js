const db = require("../../db");
const { generateToken } = require("../../auth");

module.exports = async (req, res) => {
    const managerId = req.session.managerId;
    const { email } = req.params;

    const valid = await db.queryProm('SELECT userId FROM users WHERE email=? AND managerId=? AND managerApproved=1',
        [email, managerId]);
    /* istanbul ignore next */
    if (valid instanceof Error) return res.status(500).send(valid.message);
    if (!valid.length) return res.status(404).send("No user found");
    const { userId } = valid[0];

    const previous = await db.queryProm(
        'SELECT authToken FROM authTokens WHERE userId=? AND manager=1 AND authTokenExpiration>NOW()',
        [userId]
    );
    /* istanbul ignore next */
    if (previous instanceof Error) return res.status(500).send(previous.message);

    let authToken;
    if (previous.length) {
        authToken = previous[0].authToken;
        await db.queryProm('UPDATE authTokens SET authTokenExpiration=NOW() + interval 2 hour WHERE authToken=?', [authToken]);
    } else {
        authToken = await generateToken(userId, true);
    }

    return res.send(authToken);
}
