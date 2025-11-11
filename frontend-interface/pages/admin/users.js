const db = require("../../db");

const pageSize = 30;
const sortField = {
    userId: 1,
    name: 2,
    email: 3,
    lastLoginDate: 4,
    creationDate: 5,
    strategyCount: 6,
    transactionCount: 7,
    gains: 'IFNULL(s.gains, 0)',
    'gains%': 'IF(IFNULL(s.totalBuy, 0) <> 0, s.gains / s.totalBuy, 0)',
};

module.exports = async (req, res) => {
    try {
        const page = req.query.page || 1;
        const sort = req.query.sort || "creationDate";
        const sortParam = sortField[sort] || 5;
        const sortDir = req.query.sortDir === "descending" ? "DESC" : "ASC";
        const [{ total }] = await db.queryProm('SELECT COUNT(1) total FROM users', [], true);
        const firstItemIdx = (page - 1) * pageSize;
        const users = await db.queryProm(
            `SELECT u.userId, CONCAT_WS(' ', u.firstName, u.lastName) name, u.email, u.lastLoginDate, u.creationDate,
                s.total strategyCount, t.total transactionCount, s.gains,
                CASE WHEN s.totalBuy <> 0 THEN s.gains / s.totalBuy END gainsPercent,
                u.enterprise, u.emailValidated, u.noEmailNotifs, u.managerApproved,
                m.managerId IS NOT NULL isManager, a.userId IS NOT NULL isAdmin
            FROM users u
            LEFT JOIN managers m ON m.managerUserId=u.userId
            LEFT JOIN admins a ON a.userId=u.userId
            LEFT JOIN (
                SELECT userId, COUNT(1) total, SUM(gains) gains, SUM(totalBuy) totalBuy
                FROM strategies GROUP BY userId
            ) s ON s.userId=u.userId
            LEFT JOIN (
                SELECT userId, COUNT(1) total FROM transactions GROUP BY userId
            ) t ON t.userId=u.userId
            ORDER BY ${sortParam} ${sortDir}
            LIMIT ${firstItemIdx}, ${pageSize}`,
            [], true);
        /* istanbul ignore next */
        if (users instanceof Error) return res.status(500).send(users.message);
        if (!users.length) return res.status(404).send({ message: "User not found" });
        users.total = total;
        return res.send({ users, lastPage: Math.ceil(total / pageSize) });
    } catch (e) {
        res.status(500).send({ message: e.message })
    }
}
