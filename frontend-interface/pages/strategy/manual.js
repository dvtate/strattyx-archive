/*
- This file enables manual trading
- Strategy triggers and user has to approve of the trade for it to go through
- This is accomplished by sending them a link via email/push notifications
*/


const express = require("express");
const router = express.Router();
const request = require("request-promise-native");
const globals = require("../../globals");
const db = require("../../db");

const { requireAuthMiddleware } = require("../../auth");


async function quote(symbolType, symbol) {
    return JSON.parse(await request(
        `${globals.quote_base_url}/quote/${symbolType}/${symbol}`));
}

router.get("/approve/:strategyId/:pendingTransactionId", async (req, res) => {
    const { strategyId, pendingTransactionId } = req.params;

    let s = await db.queryProm("SELECT * FROM strategies WHERE strategyId=?", [ strategyId ], true);
    const pts = await db.queryProm("SELECT isBuy, numShares FROM pendingTransactions where pendingTransactionId=?", [ pendingTransactionId ], true);
    if (!s[0] || !pts[0])
        return res.status(400).send("invalid strategy/pending transaction id");

    s = s[0];
    let unitPrice = await quote(s.symbolType, s.symbol);
	unitPrice = unitPrice.price;
	console.log({unitPrice});
    const { isBuy, numShares } = pts[0];

    try {
        const resp = await makeTrade(s.userId, s.accountId,
            s.symbol, isBuy ? numShares : -numShares, unitPrice);

        // TODO:
        if (!resp || !resp.transaction || !resp.transaction.transactionIdresp)
            return res.status(500).send("sorry that failed: " + JSON.stringify(resp));

        res.send("success");
        await db.queryProm(`INSERT INTO transactions (userId, accountId, timeOfDay,
                        symbol, isBuy, numShares, strategyId, brokerTransactionId) VALUES
                        (?, ?, NOW(4), ?, ?, ?, ?, ?)`,
                        [
                            s.userId, s.accountId,
                            s.symbol,
                            numShares > 0,
                            Math.abs(numShares),
                            s.strategyId,
                            resp.transaction.transactionId
                        ], false);
    } catch (e) {
        res.send("transaction failed");
    }

    res.send("success");
});

router.get("/trade/:strategyId/:isBuy", requireAuthMiddleware, async (req, res) => {
    const userId = req.session.userId;
    let s = await db.queryProm("SELECT * FROM strategies WHERE strategyId=? AND userId=?",
        [ req.params.strategyId, userId ], true);

    if (!s[0])
        return res.status(400).send("invalid strategy id");

    s = s[0];

    if (s.userId != userId)
        return res.status(401).send("user unauthorized");

    // TODO: finish
/*
    makeTrade(strategy.userId, strategy.accountId, strategy.symbol,
        req.params.isBuy ? strategy.buyQuantity ? strategy.sellQuantity);
*/

});



async function makeTrade(userId, accountId, symbol, quantity, unitPrice) {
    // TODO: insert into transactions?

    if (quantity != 0) {
        let firm;
        let brokerAccountId;
        try {
            const q = await db.queryProm(`SELECT B.firm, A.brokerAccountId
            FROM accounts A INNER JOIN brokers B ON B.brokerId=A.brokerId
            WHERE A.accountId=?`, [ accountId ]);

            firm = q[0].firm;
            brokerAccountId = q[0].brokerAccountId;
        } catch (e) {
            console.error("database error:", e);
            return
        }

        // remove sub-penny increments
        unitPrice = Math.round(unitPrice * 100) / 100;

        let t;
        try {
            t = await request(`${globals.broker_url}/users/${userId}/accounts/${firm}/${brokerAccountId}/trade`,
                {
                    method: "POST",
                    json: {
                        direction: quantity > 0 ? "buy" : "sell",
                        quantity: Math.abs(quantity),
                        symbol, unitPrice
                    },
                });

            return t;
        } catch (e) {
            console.error("broker api error", e);
            return t;
        }
    }
}


module.exports = router;
module.exports.makeTrade = makeTrade;
