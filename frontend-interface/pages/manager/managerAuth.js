const db = require("../../db");

async function requireManagerMiddleware(req, res, next) {
    const userId = req.session.userId;

    const getManager = await db.queryProm(
        'SELECT managerId FROM managers WHERE managerUserId=?',
        [userId]
    );
    /* istanbul ignore next */
    if (getManager instanceof Error) return res.status(500).send(getManager.message);
    if (!getManager.length) return res.status(403).send("User not a manager");
    req.session.managerId = getManager[0].managerId;
    return next();
}

module.exports = { requireManagerMiddleware };
