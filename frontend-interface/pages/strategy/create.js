const db = require("../../db");
const debug = require("debug")("frontend:strategy")
const request = require("request-promise-native");
const globals = require("../../globals");

module.exports = async (req, res) => {
    if (!req.body.strategyGroup) {
        // ex: req.body ==
        /*
        { // example body for enterprise user
            symbol : "msft",
            symbolType: "equity",
            buyCondition: '"tim_cook" twitter_user ["new"] mentions',
            sellCondition: '"potis" twitter_user ["china"] mentions',
            description: "some natural langauge description of how this works",
            buyQuantity: 5,
            sellQuantity: 2,
            // triggered values are generated here
            buyUnit: "shares",
            sellUnit: "%",
            // user id gnerated here from auth token
            accountId: 1234121432412,
            duration: 1211212,
        };
        {
            symbol : "msft",
            symbolType: "equity",
            buyCondition: '"tim_cook" twitter_user ["new"] mentions',
            sellCondition: '"potis" twitter_user ["china"] mentions',
            description: "some natural langauge description of how this works",
            buyQuantity: 5,
            sellQuantity: 5,
            buyUnit: "shares",
            sellUnit: "shares",
            accountId: 34234142343412,
            duration: 232342134,
        }
        */

        debug("Create strategy: %o", req.body);
        if (!req.body.symbol) {
            debug("No symbol");
            return res.status(400).send("Missing symbol to trade")
        }
        if (req.body.symbolType !== "equity" && req.body.symbolType !== "crypto" && req.body.symbolType !== "fiat") {
            debug("invalid symbolType: %s", req.body.symbolType);
            return res.status(400).send("Invalid symbolType");
        }
        if (!req.body.buyQuantity || !req.body.sellQuantity) {
            debug("No buyQuantity or sellQuantity");
            return res.status(400).send("Missing quantity to buy/sell")
        }
        if (!req.body.accountId) {
            debug("No account");
            return res.status(400).send("Missing account to use for trading")
        }
        if (!req.body.buyCondition && !req.body.sellCondition) {
            debug("No conditions");
            return res.status(400).send("Either buy or sell condition must be specified")
        }

        if (!req.body.duration) {
            // no date == run for 24hrs
            req.body.duration = 1000 * 60 * 60 * 24;
        } else if (req.body.duration > 1000 * 60 * 60 * 24 * 100) {
            // maximum of 100 days duration
            req.body.duration = 1000 * 60 * 60 * 24 * 100;
        }

        const now = Date.now();
        const endTs = now + req.body.duration;

        const getAccount = await db.queryProm(`SELECT 1
            FROM accounts A INNER JOIN brokers B ON B.brokerId=A.brokerId
            WHERE B.userId=? AND A.accountId=?`,
            [req.session.userId, req.body.accountId]);

        /* istanbul ignore next */
        if (getAccount instanceof Error)
            return res.status(500).send(getAccount.message);
        if (getAccount.length === 0)
            return res.status(400).send("Account not found");

        let sellQuantity = req.body.sellQuantity;
        if (!req.body.buyUnit)
            req.body.buyUnit = "shares";
        let sellUnit = req.body.sellUnit;

        let enterprise = 0;
        if (req.body.sellQuantity !== req.body.buyQuantity ||
            req.body.sellUnit !== req.body.sellUnit) {
            const getEnterprise = await db.queryProm("SELECT enterprise FROM users WHERE userId=?",
                [req.session.userId], true);

            /* istanbul ignore next */
            if (getEnterprise instanceof Error)
                return res.status(500).send(getEnterprise.message);

            /* istanbul ignore next */
            if (!getEnterprise.length)
                return res.status(500).send("User not found");

            enterprise = getEnterprise[0].enterprise;

            // if it's not enterprise strategy user must have symetric trading
            if (enterprise) {
                /*
                if (req.body.buyQuantity != req.body.sellQuantity)
                    return res.status(400).send("sell and buy quantities not equal");
                if (req.body.buyUnit != req.body.sellUnit)
                    return res.status(400).send("sell and buy units not equal");
                */
                sellQuantity = req.body.buyQuantity;
                sellUnit = req.body.buyUnit;
            }
        }

        let buyCondition = req.body.buyCondition || "";
        let sellCondition = req.body.sellCondition || "";
        // check conditions for syntax errors and optimize them for performance
        try {
            [buyCondition, sellCondition] = await Promise.all([
                request(globals.strategy_server_url + "/pp/check?condition=" + encodeURIComponent(buyCondition)),
                request(globals.strategy_server_url + "/pp/check?condition=" + encodeURIComponent(sellCondition)),
            ]);

            /* istanbul ignore next */
            if (buyCondition === "error")
                return res.status(400).send("syntax error in buy condition");
            /* istanbul ignore next */
            if (sellCondition === "error")
                return res.status(400).send("syntax error in sell condition");
        } catch (e) /* istanbul ignore next */ {
            debug(e);
        }

        let strategyType = "flipflop";
        if (sellCondition === '0') strategyType = "buy";
        if (buyCondition === '0') strategyType = "sell";

        for (; ;) {
            const id = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER)
            // try to add to table
            const e = await db.queryProm(`INSERT INTO strategies (strategyId, enterprise, symbol,
                    symbolType, buyCondition, sellCondition, description, buyQuantity,
                    sellQuantity, buyUnit, sellUnit, accountId, userId, endTs, startTs, strategyType, manualTrade)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [id, enterprise, req.body.symbol.toLowerCase(), req.body.symbolType,
                    buyCondition, sellCondition, req.body.description, req.body.buyQuantity,
                    sellQuantity, req.body.buyUnit, sellUnit,
                    req.body.accountId, req.session.userId,
                    endTs, now, strategyType, req.body.manualTrade ]);

            /* istanbul ignore else */
            if (!(e instanceof Error)) {
                // attempt to warmup strategy
                setTimeout(() => request(`${globals.strategy_server_url}/pp/warmup/${id}`, {
                    method: "POST"
                }), 10000);
                return res.send(id.toString())
            }
            /* istanbul ignore next */
            if (!e.message.match(/Duplicate entry '.+' for key 'PRIMARY'/)) {
                // some error we are not expecting
                debug("create: %O", e);
                return res.status(500).send(e.message);
            }
        }
    }
}
