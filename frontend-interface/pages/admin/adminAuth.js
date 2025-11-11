const db = require("../../db");

async function requireAdminMiddleware(req, res, next) {
    const userId = req.session.userId;

    const getAdmin = await db.queryProm(
        'SELECT permissions FROM admins WHERE userId=?',
        [userId]
    );
    /* istanbul ignore next */
    if (getAdmin instanceof Error) return res.status(500).send(getAdmin.message);
    if (!getAdmin.length) return res.status(403).send("User not an admin");
    req.session.admin = true;
    req.session.adminPermissions = getAdmin[0].permissions.split(',');
    return next();
}

module.exports = { requireAdminMiddleware };
