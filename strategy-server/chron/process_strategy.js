
const parse = require("../parse/parse");
const pp = require("../parse/preprocessor");
const db = require("../db");
const broker = require("../broker_api");
const globals = require("../globals");

const price = require("../data/stock_data").quote;
const exchange = require("../data/forex").quote;
const frontend = require("../frontend_interface");

const toNl = require("../parse/to_nl");

const av = new require("alphavantage")({ key: globals.alphavantage_key });


/*
Strategy types:
- flipflop repeating: only ever processing buy/sell.
    1. after buy triggered only process sell
    2. after sell triggered only process buy
    3. goto 1
- cyclical: process buy & sell condition every time
    1. let amt = 0
    2. add/sub from amt depending on condition results
    3. buy/sell amt shares

- single-use:
    - only buy: automated entry
    - only sell: automated exit
    - only buy-sell: single iteration
    - only sell-buy: single iteration
*/

module.exports = async strategy => {

    const s_cpy = JSON.stringify(strategy);

    // check only conditions that are relevant to strategy
    let conds = await getConds(strategy);

    let unitPrice;
    // get usd price per unit
    if (conds[0].bool || conds[1].bool)
        unitPrice = strategy.symbolType == "crypto" ?
            (await exchange(strategy.symbol)).price
            : (await price(strategy.symbol)).price;


    let changed = false;

    // react to buy condition
    let amt = 0;

    // number of shares to move over
    function calcAmt(unit) {
        if (unit == '$') {
            let ret = strategy.buyQuantity / unitPrice;
            if (strategy.symbolType == "equity")
                ret = Math.floor(ret);
            return ret;
        }

        return strategy.buyQuantity;
    }

    // strategyType = enum('flipflop','cyclic','buy','sell','buy-sell','sell-buy')
    switch (strategy.strategyType) {
    case "flipflop":
        if (conds[0].bool)
            conds[1] = await parse(pp.rt(strategy.sellCondition, strategy));
        else if (conds[1].bool)
            conds[0] = await parse(pp.rt(strategy.buyCondition, strategy));

        // both conditions true => cancel out
        if (conds[0].bool && conds[1].bool)
            break;

        if (!strategy.buyTriggered && conds[0].bool) {

            strategy.buyTriggered = true;
            strategy.sellTriggered = false;

            amt += calcAmt(strategy.buyUnit);
            console.log("buy:", amt);
            strategy.sellQuantity = amt;
            strategy.sellUnit = "shares";
            changed = true;

        } else if (!strategy.sellTriggered && conds[1].bool) {
            strategy.buyTriggered = false;
            strategy.sellTriggered = true;
            amt -= calcAmt(strategy.sellUnit);
            console.log("sell:", amt);
            changed = true;

        }
        break;

    case "cyclic":
        if (!strategy.buyTriggered && conds[0].bool) {
            const sell = await parse(strategy.sellCondition);
            if (!sell.bool) {
                strategy.buyTriggered = true;
                // todo: add percent
                amt += calcAmt(strategy.buyUnit);
                changed = true;
            }

        } else if (strategy.buyTriggered && !conds[0].bool) {
            strategy.buyTriggered = false;
            changed = true;
        }

        // react to sell condition
        if (!strategy.sellTriggered && conds[1].bool) {
            const buy = await parse(strategy.buyCondition);
            if (!buy.bool) {
                strategy.sellTriggered = true;
                // todo: add percent
                amt -= calcAmt(strategy.sellUnit);
                changed = true;
            }
        } else if (strategy.sellTriggered && !conds[0].bool) {
            strategy.sellTriggered = false;
            changed = true;
        }
        break;

    case "buy":
        if (conds[0].bool) {
            amt += calcAmt(strategy.buyUnit);

            // prevent retriggering
            strategy.buyTriggered = true;
            strategy.endTs = Date.now();
            changed = true;
        }
        break;

    case "sell":
        if (conds[1].bool) {
            amt -= calcAmt(strategy.sellUnit);

            // prevent retriggering
            strategy.sellTriggered = true;
            strategy.endTs = Date.now();
            changed = true;
        }
        break;

    case "buy-sell":
        if (!strategy.buyTriggered && conds[0].bool) {
            amt += calcAmt(strategy.buyUnit);
            strategy.buyTriggered = true;
            changed = true;

        } else if (strategy.buyTriggered && conds[1].bool) {
            amt -= calcAmt(strategy.sellUnit);
            strategy.sellTriggered = true;
            strategy.endTs = Date.now();
            changed = true;
        }
        break;
    case "sell-buy":
        if (!strategy.sellTriggered && conds[1].bool) {
            amt -= calcAmt(strategy.sellUnit);
            strategy.buyTriggered = true;
            changed = true;

        } else if (strategy.sellTriggered && conds[0].bool) {
            amt += calcAmt(strategy.buyUnit);
            strategy.sellTriggered = true;
            strategy.endTs = Date.now();
            changed = true;
        }
        break;

    default:
        console.error("invalid strategyType: ", strategy.strategyType);
        return null;
    }


    try {
        if (conds[0].state && conds[0].state.resolutions)
            storeResolutions(conds[0].state.resolutions, strategy.symbol, strategy.symbolType);
        if (conds[1].state && conds[1].state.resolutions)
            storeResolutions(conds[1].state.resolutions, strategy.symbol, strategy.symbolType);
    } catch (e) {
        console.error(e);
    }


    // make trade if needed
    if (amt != 0) {

        let err = false;
        if (strategy.manualTrade) {
            err = await manualTrade(strategy, amt, conds);

        } else {
            err = await makeTransaction(strategy, amt, unitPrice, err);
            // account deleted
            if (err == "missing account") {
                await updateDbEntry(strategy);
                return null;
            }

            try {
                // notify on err
                if (err) {
                    handleErrors(err, strategy, s_cpy, amt);
                    return null;

                // notify on success
                } else {

                    let resolutions = [];

                    if (conds[0].state && conds[0].state.resolutions)
                        resolutions = resolutions.concat(conds[0].state.resolutions.map(r =>
                            r.resources[0] ? `${r.resources[0].relevance || ""}\n${r.resources[0].link || ""}` : ""));

                    if (conds[1].state && conds[1].state.resolutions)
                        resolutions = resolutions.concat(conds[1].state.resolutions.map(r =>
                            r.resources[0] ? `${r.resources[0].relevance || ""}\n${r.resources[0].link || ""}` : ""));

                    await frontend.notifyUser(strategy.userId, "Strategy Triggered",
                        `Your strategy triggered${ strategy.manualTrade ? "" : `, ${amt > 0 ? "buying" : "selling"} ${
                        Math.abs(amt)} shares of ${strategy.symbol}`}.
                        ${ resolutions.length ? "\nHere's Why:" : "" }
                        ${ resolutions.reduce((s, r) => s + '\n' + r, "") }
                        ----
                        Strategy Description: ${strategy.description}
                        Strategy Condition: ${await toNl(amt > 0 ?  strategy.buyCondition : strategy.sellCondition)}
                        Strategy Action: ${amt > 0 ? "buy" : "sell"} ${Math.abs(amt)} shares of ${strategy.symbol}
                        `);
                }
            } catch (e) {
                console.error("strategy notification failed for strategy: ", strategy.strategyId);
            }
        }
    }


    if (changed)
        await updateDbEntry(strategy);

    return null;
};


async function getConds(strategy) {
    // check only conditions that are relevant to strategy
    let condReq;

    switch (strategy.strategyType) {
        case "flipflop":
            condReq = [
                !strategy.buyTriggered ? parse(pp.rt(strategy.buyCondition, strategy)) : { bool : false },
                strategy.buyTriggered ? parse(pp.rt(strategy.sellCondition, strategy)) : { bool : false },
            ];
            break;
        case "cyclic":
            condReq = [
                parse(pp.rt(strategy.buyCondition, strategy)),
                parse(pp.rt(strategy.sellCondition, strategy)),
            ];
            break;
        case "buy":
            condReq = [
                parse(pp.rt(strategy.buyCondition, strategy)),
                { bool: false }
            ];
            break;
        case "sell":
            condReq = [
                { bool: false },
                parse(pp.rt(strategy.sellCondition, strategy)),
            ];
            break;
        case "buy-sell":
            condReq = [
                !strategy.buyTriggered ? parse(pp.rt(strategy.buyCondition, strategy)) : { bool : false },
                strategy.buyTriggered ? parse(pp.rt(strategy.sellCondition, strategy)) : { bool : false },
            ];
            break;
        case "sell-buy":
            condReq = [
                strategy.sellTriggered ? parse(pp.rt(strategy.buyCondition, strategy)) : { bool : false },
                !strategy.sellTriggered ? parse(pp.rt(strategy.sellCondition, strategy)) : { bool : false },
            ];
            break;

        default:
            console.error("invalid strategyType: ", strategy.strategyType);
            return null;

    }

    return await Promise.all(condReq);

}

async function handleErrors(err, strategy, s_cpy, amt, conds) {
    // if we encounter these error messages the broker isn't broken
    // anything else and we need to reconnect with the broker
    const nonfatalErrors = [
        "Market currently closed",
        "Transaction blocked due to Day Trader rule.",
        "Not enough shares to complete sale.",
        "Only whole quantities of shares are supported",
        "Not enough cash to complete purchase",
        "Symbol not found",
        "Network error, please try again",
        "Invalid currency",
        "Could not obtain quote",
        "Asset symbol must be provided",
        "No userId or firmId or brokerAccountId in request",
        "Trade direction must be either \"sell\" or \"buy\", got",
        "Quantity must be positive, got ",
        "broker trading error",
        "database error",
        "transaction id not received from broker",
        "strattyx experienced a database error, sorry",
        "strattyx broker service experienced and error, (likely temporary outage), sorry"
    ];


    console.log("handling error: ", err);
    const fatal = err && ((typeof err != "string") || !nonfatalErrors.some(msg => err.startsWith(msg)));
    console.log("fatal?:", fatal);
    if (fatal) {

        try {
            const q = await db.queryProm(`SELECT B.firm, A.brokerId, A.brokerAccountId
            FROM accounts A INNER JOIN brokers B ON B.brokerId=A.brokerId
            WHERE A.accountId=?`, [ strategy.accountId ], true);

            const firm = q[0].firm;
            const brokerAccountId = q[0].brokerAccountId;
            const brokerId = q[0].brokerId;

            await db.queryProm(`UPDATE brokers SET error=1,errorMessage=? WHERE brokerId=?;`, [ err, brokerId ]);

            try {
                await frontend.notifyUser(strategy.userId, "Need to Reauthenticate broker", `
                    We got an unexpected result from your broker and believe it may be recur.
                    Please re-authenticate the broker in the strattyx app to continue using it in
                    your strategies. Sorry for any trouble this my cause.

                    Thanks,
                    Strattyx

                    ---
                    Error received: ${err}
                    Firm: ${firm}
                `);
            } catch (e) {
                console.error(e);
            }
        } catch (e) {
            console.error(e);
        }

    }


    strategy = JSON.parse(s_cpy);
    let d = JSON.parse(strategy.data || "{}");

    // send notifications every 2 hrs
    if (!d.error || (d.error.name != err || Date.now() - d.error.ts > 1000 * 60 * 60 * 2)) {

        try {
            let resolutions = [];
            try {
                if (conds[0].state && conds[0].state.resolutions)
                    resolutions = resolutions.concat(conds[0].state.resolutions.map(r =>
                        r.resources[0] ? `${r.resources[0].relevance || ""}\n${r.resources[0].link || ""}` : ""));

                if (conds[1].state && conds[1].state.resolutions)
                    resolutions = resolutions.concat(conds[1].state.resolutions.map(r =>
                        r.resources[0] ? `${r.resources[0].relevance || ""}\n${r.resources[0].link || ""}` : ""));
            } catch (e) { }

            await frontend.notifyUser(strategy.userId, "Strategy May have Failed", `
Your strategy has triggered, however we were unable to make a trade.
Reason: ${err}
Common reasons: after-hours, no funds, invalid sell, changed credentials, etc.
----
${ resolutions.length ? "\n based on the following data:\n" : "" }
${ resolutions.reduce((s, r) => s + '\n' + r, "") }
----
Strategy description: ${strategy.description}
Strategy action: ${amt > 0 ? "buy" : "sell"} ${amt > 0 ? strategy.buyQuantity : strategy.sellQuantity
    } ${amt > 0 ? strategy.buyUnit : strategy.sellUnit } of ${strategy.symbol} (${strategy.symbolType})
Strategy Condition: ${await toNl(amt > 0 ?  strategy.buyCondition : strategy.sellCondition)}`);
        } catch(e) {
            console.error("strategy failed norification error", e);
        }

        d.error = {
            name: err,
            ts: Date.now(),
        };

        strategy.data = JSON.stringify(d);
        await updateDbEntry(strategy);
    }
}
async function updateDbEntry(s) {

    let query = `UPDATE strategies SET ${
        Object.keys(s).map(k => ` ${k} = ?`).join(",")
        } WHERE strategyId = ?`;
    const values = Object.keys(s).map(k => s[k]);
    values.push(s.strategyId);
    try {
        await db.queryProm(query, values);
    } catch (e) {
        console.error(e.sqlMessage)
    }
}


async function manualTrade(strategy, amt, conds) {

    try {
        await db.queryProm("INSERT INTO pendingTransactions (strategyId, userId, \
            timeOfDay, numShares, isBuy) VALUES (?, ?, NOW(4), ?, ?);", [
                strategy.strategyId, strategy.userId,
                Math.abs(amt), amt > 0
            ], false);
        let ptid = await db.queryProm("SELECT pendingTransactionId FROM pendingTransactions \
        WHERE strategyId=? ORDER BY timeOfDay DESC LIMIT 1;", [
                strategy.strategyId,
            ], false);

        ptid = ptid[0].pendingTransactionId;

        let resolutions = [];

        if (conds[0].state && conds[0].state.resolutions)
            resolutions = resolutions.concat(conds[0].state.resolutions.map(r =>
                r.resources[0] ? `${r.resources[0].relevance || ""}\n${r.resources[0].link || ""}` : ""));

        if (conds[1].state && conds[1].state.resolutions)
            resolutions = resolutions.concat(conds[1].state.resolutions.map(r =>
                r.resources[0] ? `${r.resources[0].relevance || ""}\n${r.resources[0].link || ""}` : ""));

        // reduce annoying error messages
        const isWeekend = (function(){
            const d = (new Date()).getDay();
            return d == 0 || d == 6;
        });

        if (strategy.symbolType == "equity") {
            const m = await marketOpen(strategy.symbol);
            console.log(m);
        }
        if (strategy.symbolType == "equity" && isWeekend)
            return;

        await frontend.notifyUser(strategy.userId, "Strategy Awaiting Approval",
        `Your strategy has a trade to approve:
Would you like to ${amt > 0 ? "buy" : "sell"} ${Math.abs(amt)} shares of ${
strategy.symbol}?
${ resolutions.length ? "\n based on the following data:\n" : "?" }
${ resolutions.reduce((s, r) => s + '\n' + r, "") }
----
Strategy description: ${strategy.description}
Strategy Condition: ${await toNl(amt > 0 ?  strategy.buyCondition : strategy.sellCondition)}
----
Approve transaction: https://api.strattyx.work/static/approve?strategyId=${strategy.strategyId}&transactionId=${ptid}
        `, {
            "approve": `https://api.strattyx.work/static/approve?strategyId=${strategy.strategyId}&transactionId=${ptid}`
        }, strategy.strategyId);
    } catch(e) {
        console.error("manual trade error: ", e);
        return "manual trading error";
    }
}

function storeResolutions(resolutions, symbol, symbolType) {
    if (!resolutions.length)
        return;

    resolutions = resolutions.map(r => r.resources[0]);
    for (const r of resolutions)
        if (r && r.link)
            frontend.myRobot.addArticle(symbol, symbolType, r.link, r.title, r.source);
}


// is the market open?
async function marketOpen(symbol){
    // check if market is open
    const isMarketOpenFromAVSymbol = (alphaVantageSymbolInfo) => {
        const marketOpen = alphaVantageSymbolInfo["5. marketOpen"];
        const marketOpenHour = Number(marketOpen.substr(0, 2));
        const marketOpenMinute = Number(marketOpen.substr(3));
        const marketClose = alphaVantageSymbolInfo["6. marketClose"];
        const marketCloseHour = Number(marketClose.substr(0, 2));
        const marketCloseMinute = Number(marketClose.substr(3));
        const timezone = alphaVantageSymbolInfo["7. timezone"];
        const timezoneDiff = Number(timezone.substr(3));

        const marketClosed = { errorMessage: "Market currently closed" };
        const now = new Date();
        now.setTime(now.getTime() + timezoneDiff * 1000 * 60 * 60); // go to exchange's timezone
        // debug("Current time @ exchange: %s", now);
        // debug("Open Hour=%d Minute=%d Close Hour=%d Minute=%d", marketOpenHour, marketOpenMinute, marketCloseHour, marketCloseMinute);
        if (now.getDay() === 0 || now.getDay() === 6) return marketClosed; // can't trade Sun/Sat
        if (now.getHours() < marketOpenHour) return marketClosed; // can't trade before market open
        if (now.getHours() === marketOpenHour && now.getMinutes() < marketOpenMinute) return marketClosed; // can't trade before market open
        if (now.getHours() > marketCloseHour) return marketClosed; // can't trade after market close
        if (now.getHours() === marketCloseHour && now.getMinutes() > marketCloseMinute) return marketClosed; // can't trade after market close
        return;
    };

    //
    const searchList = await av.data.search(symbol);
    if (!searchList || !searchList.bestMatches) return { errorMessage: "Network error, please try again" };
    const symbolInfo = searchList.bestMatches.find(s => s["1. symbol"] === symbol);
    if (!symbolInfo) return { errorMessage: "Symbol not found" };
    const currency = symbolInfo["8. currency"];
    if (currency !== "USD") return { errorMessage: "Invalid currency" };
    const marketStatus = isMarketOpenFromAVSymbol(symbolInfo);
    if (marketStatus) return marketStatus;

    return true;
}


async function makeTransaction(strategy, amt, unitPrice, err) {

    // try to process transaction
    let brokerTransactionId, brokerUnitPrice;

    try {
        // try make trade
        const brokerTransaction = await broker.trade(
            strategy.userId, strategy.accountId,
            strategy.symbol, amt, unitPrice);

        if (brokerTransaction == null)
            return "missing account";

        if (brokerTransaction.transaction) {
            brokerTransactionId = brokerTransaction.transaction.transactionId;
            brokerUnitPrice = brokerTransaction.transaction.unitPrice;
        }
        console.log({ brokerTransaction });
        // success
        if (brokerTransactionId) {
            console.log(`Completed transaction ${brokerTransactionId} for strategy ${strategy.strategyId}`);

        // fail
        } else {
            err = brokerTransaction.errorMessage
            || brokerTransaction.transaction.errorMessage
            || "transaction id not received from broker";
            console.log(`Broker returned: ${JSON.stringify(brokerTransaction)} for strategy ${strategy.strategyId}`);
        }
    } catch (e) {
        console.error("broker trading error", e);
        err = "broker trading error";
    }

    // if succesful, put into transactions table
    if (!err) {

        try {
            await db.queryProm(`INSERT INTO transactions (userId, accountId, timeOfDay,
            symbol, isBuy, numShares, strategyId, brokerTransactionId, pricePerShare) VALUES
            (?, ?, NOW(4), ?, ?, ?, ?, ?, ?)`,
            [
                strategy.userId, strategy.accountId,
                strategy.symbol,
                amt > 0,
                Math.abs(amt),
                strategy.strategyId,
                brokerTransactionId,
                brokerUnitPrice || null
            ], false);

        } catch (e) {
            err = "database error";
            console.error("failed to write to transactions table: ", e);
        }
    }

    return err;
}