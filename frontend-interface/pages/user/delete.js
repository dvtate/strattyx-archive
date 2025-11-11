const db = require("../../db");
// const debug = require("debug")("frontend:user");

const queries = [ // order is important so not to violate eventual foreign key constraints
    "DELETE FROM marketRates WHERE userId=?",
    "UPDATE transactions SET userId=0 WHERE userId=?",
    "UPDATE strategies SET userId=0, endTs=UNIX_TIMESTAMP()*1000 WHERE userId=?",
    "DELETE A FROM accounts A INNER JOIN brokers B ON B.brokerId=A.brokerId WHERE B.userId=?",
    "DELETE FROM brokers WHERE userId=?",
    "DELETE T FROM paperBrokerTransactions T INNER JOIN paperBrokerAccounts A ON A.paperBrokerAccountId=T.paperBrokerAccountId WHERE A.userId=?",
    "DELETE FROM paperBrokerAccounts WHERE userId=?",
    "DELETE T FROM cryptosimBrokerTransactions T INNER JOIN cryptosimBrokerAccounts A ON A.cryptosimBrokerAccountId=T.cryptosimBrokerAccountId WHERE A.userId=?",
    "DELETE FROM cryptosimBrokerAccounts WHERE userId=?",
    "DELETE FROM authTokens WHERE userId=?",
    "DELETE FROM users WHERE userId=?",
    "DELETE FROM devices WHERE userId=?",
];

const deleteUser = async (userId) => {
    let rows = 0;
    // table deletion must follow a specific order, therefore we can't use Promise.all
    for (let i = 0; i < queries.length; i++) {
        const q = await db.queryProm(queries[i], [ userId ]);
        /* istanbul ignore next */
        if (q instanceof Error) {
            // return res.status(500).send({ message: q.message });
            return q;
        }
        rows += q.affectedRows;
    }

    /* Too soon

    // if we deleted strategies leased, we have to update the ratings/counts
    await db.queryProm(`UPDATE marketStrategies M,
        (SELECT strategyId, AVG(rate) avgReview, COUNT(1) numReviews FROM marketRates GROUP BY strategyId) R,
        (SELECT originalStrategyId, COUNT(1) numUsers FROM strategies GROUP BY originalStrategyId) S
            SET M.avgReview=R.avgReview, M.numReviews=R.numReviews, M.totalUsers=IFNULL(S.numUsers,0)+1
            WHERE R.strategyId=M.strategyId AND S.originalStrategyId=M.strategyId`);

    */
    return rows;
};

module.exports = { deleteUser };
