const request = require("request-promise-native");
const fs = require("fs");
const express = require("express");
const router = express.Router();

const globals = require("../globals");
const { requireAuthMiddleware, authUserSafe } = require("../auth");
const db = require("../db");

const { gainsHist, gains } = require("./financial/gains");

//
async function getUser(userId) {
    const matches = await db.queryProm("SELECT firstName, lastName, username, enterprise FROM users WHERE userId=?;", [userId], true);
    return matches[0] || null;
}

//
async function getBroker(brokerId) {
    const matches = await db.queryProm("SELECT firm FROM brokers WHERE brokerId=?;", [brokerId], true);
    return matches[0] || null;
}

async function getBrokerAccount(accountId, userId, token) {
    let brokers = await db.queryProm("SELECT brokerId, firm from brokers WHERE userId=?",
        [userId], true);

    if (!brokers[0])
        throw "user has no brokers";

    let accounts = await db.queryProm("SELECT * FROM accounts WHERE brokerId IN (?) AND accountId=?;",
        [brokers.map(b => b.brokerId), accountId], true);

    let ret = accounts[0];
    if (!ret)
        throw "user has no accounts";

    // add firm
    ret.firm = brokers.find(b => b.brokerId == ret.brokerId).firm;

    const transactions = await db.queryProm("SELECT * from transactions WHERE accountId=? AND pricePerShare IS NOT NULL;",
        [accountId], true);

    try {
        ret.gainsHist = gainsHist(transactions);
        const ks = Object.keys(ret.gainsHist).sort();
        ret.gains = ret.gainsHist[ks[ks.length - 1]] || 0;
        ret.gainsHist[Date.now()] = ret.gains;
    } catch (e) {
        ret.gains = gains(transactions);
        console.error(e);
    }
    try {
        ret.balance = await request(`http://127.0.0.1/broker/${ret.firm}/${accountId}`, {
            headers: {
                Authorization: 'Bearer ' + token,
            }
        });
        ret.balance = JSON.parse(ret.balance).balance.cashBalance;
    } catch (e) { /* */ }

    return ret;
}

async function getStrategy(strategyId, userId) {

    //
    function gainsHist(transactions) {
        transactions.map(t => {
            t.timeOfDay = Date.parse(t.timeOfDay) || t.timeOfDay;
            return t;
        });

        let funds = 0;
        let balance = 0;
        let ret = {};

        for (const t of transactions)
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

        let ks = Object.keys(ret).sort();
        // todo: don't filter couples
        let prev = undefined, pprev = undefined;
        let compressed = {};
        ks.forEach(k => {
            if (!(ret[k] == prev && pprev == prev)) {
                compressed[k] = ret[k];
                prev = ret[k];
            }
        });

        return compressed;
    }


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
            return funds;
    }



    const matches = await db.queryProm("SELECT * FROM strategies WHERE strategyId=?;", [strategyId], true);
    if (!matches[0])
        return null;

    let strat = matches[0];

    const transactions = await db.queryProm("SELECT * FROM transactions WHERE strategyId=?;", [strategyId], true);

    if (transactions instanceof Error) {
        console.error("couldn't get strategy transactions: ", transactions);
        strat.gainsHist = {};
        strat.gains = 0;
    }

    strat.gains = strat.gainsHist = 0;
    strat.unitPrice = 1;

    try {
        strat.gainsHist = gainsHist(transactions);

        try {
            strat.gains = await gains(transactions, strat);
        } catch (e) {
            console.error(e);
            const ks = Object.keys(strat.gainsHist).sort();
            strat.gains = strat.gainsHist[ks[ks.length - 1]] || 0;
        }
        strat.gainsHist[Math.min(Date.now(), strat.endTs)] = strat.gains;
        const lastT = transactions[transactions.length - 1] || { pricePerShare: 1 };
        strat.unitPrice = lastT.pricePerShare;
    } catch (e) {
        console.error("describe strategy gainsHist:", e);
    }

    try {
        strat.buyConditionEnglish = await request(globals.strategy_server_url
            + "/pp/nl?condition=" + encodeURIComponent(strat.buyCondition));
        strat.sellConditionEnglish = await request(globals.strategy_server_url
            + "/pp/nl?condition=" + encodeURIComponent(strat.sellCondition));
    } catch (e) {
        console.error("nl conversion error: ", e);
    }
    // purchased
    if (userId != strat.userId || (strategyId != strat.originalStrategyId && strat.originalStrategyId != null)) {
        delete strat.buyCondition;
        delete strat.sellCondition;
        delete strat.description;
    }

    return JSON.parse(JSON.stringify(strat));
}


async function getMarketStrategy(marketStrategyId) {
    const matches = await db.queryProm(
        "SELECT * FROM marketStrategies WHERE strategyId=?",
        [marketStrategyId], true);

    if (!matches.length)
        return null;
    const ms = matches[0];
    ms.strategy = await getStrategy(ms.strategyId);

    // hide conditions
    delete ms.strategy.buyCondition;
    delete ms.strategy.sellCondition;

    return ms;
}


async function getPortfolio(userId) {
    // rn we don't have anything for getting positions
    //    other than what they're using in their strategies
    const stratPositions = await db.queryProm(
        "SELECT symbol, symbolType, buyQuantity from strategies where userId=? and startTs>? and endTs<?", 
        [ userId, Date.now(), Date.now() ],
        true);

    let agregatePositions = {};
    stratPositions.forEach(p => {
        const k = p.symbol + ':' + p.symbolType;
        if (agregatePositions[k])
            agregatePositions[k].shares += p.buyQuantity;
        else
            agregatePositions[k] = { shares: p.buyQuantity };
    });

    return {
        positions: [],

    };

}

async function getSymbol(symbol, symbolType) {



    return {
        
    }
}

router.get("/user", requireAuthMiddleware,
    async (req, res) => {
        const users = await db.queryProm(
            `SELECT firstName, lastName, username, email,
                noEmailNotifs, emailValidated, simulatorCashBalance, creationDate FROM
                users WHERE userId=?;`,
            [req.session.userId], true);

        res.json(users[0] || null);
    });
/*
// describe user's simulation balance over time
router.get("/balance", requireAuthMiddleware, async (req, res) => {
    const user = await db.queryProm("SELECT creationDate, simulatorCashBalance from users where userId=?", [ req.session.userId ], true);
    const balanceHist = await db.queryProm("SELECT * FROM simBalAdjustments WHERE userId=?;", [ req.session.userId ], true);

    // add a balance timeline to the return object
    let bal = 50000;
    let ret = {};

    for (const t in tHist) {

    }

    res.send("not implemented yet");

});
*/
router.get("/user/:userId",
    requireAuthMiddleware,
    (req, res) => {
        // { firstName: "John", lastName: "Smith", username: "jsmith", enterprise: true }

        getUser(req.params.userId)
            .then(res.json)
            .catch(e => {
                console.error("/describe/user/: ", e);
                res.status(500).send(e);
            });
    });


const embedHtmlTemplate = fs.readFileSync("pages/templates/broker_gains_graph.html").toString();
router.get("/account/:accountId/embed", async (req, res) => {

    const blankPage = "<!doctype html><html><head><style>html{background-color:#4267f9;}</style></head></html>";
    if (!req.query.token)
        return res.status(401).send("missing token");
    if (!req.params.accountId)
        return res.status(400).send("missing accountId");

    const user = await authUserSafe(decodeURIComponent(req.query.token));
    if (user.error) return res.status(401).send(blankPage);

    const acctData = await getBrokerAccount(req.params.accountId, user.userId, req.query.token);
    res.send(embedHtmlTemplate.replace("{{broker_data}}", JSON.stringify(acctData)));

});

router.get("/account/:accountId", requireAuthMiddleware,
    async (req, res) => {
        getBrokerAccount(req.params.accountId, req.session.userId, req.get("Authorization"))
            .then(r => {
                // console.log(r);
                res.json(r);
            })
            .catch(e => {
                console.error("/describe/account/: ", e);
                if (typeof e == "string")
                    return res.status(400).send(e);
                res.status(500).send("server error");
            });
    });


// todo: rewrite probably
router.get("/broker/:brokerId", requireAuthMiddleware,
    async (req, res) => {
        // { firm: "robinhood", }
        getBroker(req.params.brokerId)
            .then(res.json)
            .catch(e => {
                console.error("/describe/broker/: ", e);
                res.status(500).send(e);
            });
    });


router.get("/strategy/:strategyId", requireAuthMiddleware,
    async (req, res) => {
        getStrategy(req.params.strategyId, req.session.userId)
            .then(s => res.json(s))
            .catch(e => {
                console.error("/describe/strategy/: ", e);
                res.status(500).send(e);
            });
    });

router.get("/market-strategy/:strategyId", requireAuthMiddleware,
    async (req, res) => {
        getMarketStrategy(req.params.strategyId, req.session.userId)
            .then(res.json)
            .catch(e => {
                console.error("/describe/marketStrategy/: ", e);
                res.status(500).send(e);
            })

    });

module.exports = router;
