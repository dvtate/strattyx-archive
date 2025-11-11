// this endpoint
const express = require("express");
const router = express.Router();
const db = require("../../db");
const debug = require("debug")("frontend:strategy:list");

router.get("/", async (req, res) => {
    const userId = req.session.userId;

    let userStrategies = await db.queryProm(`SELECT enterprise, strategyId, symbol, symbolType, description,
        buyQuantity, sellQuantity, buyUnit, sellUnit, accountId, userId, originalStrategyId, endTs,
        IF(originalStrategyId IS NULL, buyCondition, NULL) buyCondition,
        IF(originalStrategyId IS NULL, sellCondition, NULL) sellCondition
        FROM strategies WHERE userId=?;`, [ userId ], true);

    if (userStrategies instanceof Error) {
        console.error(userStrategies);
        return res.status(500).send(userStrategies.message);
    }

    const addGains = async s => {

        const transactions = await db.queryProm("SELECT * FROM transactions WHERE strategyId=? AND userId=?;",
            [ s.strategyId, userId ], true);

        if (transactions instanceof Error) {
            console.error("couldn't get strategy transactions: ", transactions);
            s.gains = 0;
            s.gainsHist = {};
            return s;
        }


        try {
            s.gainsHist = gainsHist(transactions);

            try {
                s.gains = await gains(transactions, s) || 0;
            } catch (e) {
                debug(e);
                const ks = Object.keys(s.gainsHist).sort();
                s.gains = s.gainsHist[ks[ks.length - 1]] || 0;
            }
            s.gainsHist[Math.min(Date.now(), s.endTs)] = s.gains;

        } catch (e) {
            debug(e);
        }
        /*
        try {
            s.gains = await gains(transactions, s);
        } catch (e) {
            debug(e);
        }

        try {
            s.gainsHist = gainsHist(transactions);
        } catch (e) {
            debug(e);
        }
        */
        return s;

    };

    userStrategies = await Promise.all(userStrategies.map(addGains)).catch(e => {
        console.error("strategy list err:");
        console.error(e);

        res.json(userStrategies || []);
        return undefined;
    });

    res.json(userStrategies || []);
});


module.exports = router;


//
async function gains(transactions, strategy) {
    async function getLiveUnitPrice(asset, symbol) {
        // TODO: use actual market data so users can refresh page and see new numbers
        return transactions[transactions.length - 1].pricePerShare;
    }

    transactions.map(t => {
        t.timeOfDay = Date.parse(t.timeOfDay) || t.timeOfDay;
        return t;
    });

    let funds = 0;
    let balance = 0;

    for (const t of transactions)
        // simulate buy/sell
        if (t.isBuy) {
            balance += t.numShares;
            funds -= t.pricePerShare * t.numShares;
        } else {
            balance -= t.numShares;
            funds += t.pricePerShare * t.numShares;
        }


    if (balance)
        return balance * (await getLiveUnitPrice(strategy.symbolType, strategy.symbol)) + funds;
    else
        return funds
}

//
function gainsHist(transactions) {
    transactions.map(t => {
        t.timeOfDay = Date.parse(t.timeOfDay) || t.timeOfDay;
        return t;
    });

    let funds = 0;
    let balance = 0;
    let ret = {};

    for (const t of transactions) {
        // simulate buy/sell
        if (t.isBuy) {
            balance += t.numShares;
            funds -= t.pricePerShare * t.numShares;
            ret[t.timeOfDay] = balance * t.pricePerShare + funds;
        } else {
            balance -= t.numShares;
            funds += t.pricePerShare * t.numShares;
            ret[t.timeOfDay] = balance * t.pricePerShare + funds;
        }
    }
    let ks = Object.keys(ret).sort();
    let prev = undefined;
    let compressed = {};
    ks.forEach(k => {
        if (ret[k] != prev) {
            compressed[k] = ret[k];
            prev = ret[k];
        }
    });

    return compressed;
}
