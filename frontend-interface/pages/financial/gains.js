const db = require("../../db");

function gainsHist(transactions) {
    // convert to epoch ms
    transactions.map(t => {
        t.timeOfDay = Date.parse(t.timeOfDay) || t.timeOfDay;
        return t;
    });

    let funds = 0; // free monies
    const balance = {}; // # shares
    const pps = {};  // # price per share
    const ret = {};  // timeline

    function totalValue() {
        let v = funds;
        for (const sym in balance)
            v += balance[sym] * pps[sym];
        return v;
    }

    // simulate buy/sell for each transaction, tracking balance
    for (const t of transactions) {
        if (!t.pricePerShare)
            continue;

        if (t.isBuy) {
            balance[t.symbol] = (balance[t.symbol] || 0) + t.numShares;
            pps[t.symbol] = t.pricePerShare;
            funds -= t.pricePerShare * t.numShares;
            ret[t.timeOfDay] = totalValue();

        } else {
            balance[t.symbol] = (balance[t.symbol] || 0) - t.numShares;
            pps[t.symbol] = t.pricePerShare;
            funds += t.pricePerShare * t.numShares;
            ret[t.timeOfDay] = totalValue();

        }
    }

    // remove Duplicates
    const ks = Object.keys(ret).sort();

    // remove any run of same values more than a 2 long
    let prev = undefined, pprev = undefined;
    const compressed = {};
    ks.forEach(k => {
        if (!(ret[k] == prev && pprev == prev)) {
            compressed[k] = ret[k];
            pprev = prev;
            prev = ret[k];
        }
    });

    return compressed;
}


function gains(transactions) {
    transactions.map(t => {
        t.timeOfDay = Date.parse(t.timeOfDay) || t.timeOfDay;
        return t;
    });

    let funds = 0;
    const balance = {};
    const pps = {};

    for (const t of transactions)
        // simulate buy/sell
        if (t.isBuy) {
            balance[t.symbol] = (balance[t.symbol] || 0) + t.numShares;
            funds -= t.pricePerShare * t.numShares;
            pps[t.symbol] = t.pricePerShare;
        } else {
            /*
            if (!balance[t.symbol])
                console.error("invalid sell: ", t);
            */

            balance[t.symbol] = (balance[t.symbol] || 0) - t.numShares;
            funds += t.pricePerShare * t.numShares;
            pps[t.symbol] = t.pricePerShare;
        }

    function totalValue() {
        // TODO: get live unit price
        // harder bc we don't know asset type..
        let v = funds;
        for (const sym in balance)
            v += balance[sym] * pps[sym];
        //console.log(v)
        return v;
    }

    return totalValue();
}

async function getAccountGains(accountId) {
    const transactions = await db.queryProm("SELECT * FROM transactions WHERE accountId=? AND pricePerShare IS NOT NULL",
        [accountId], true);

    const ret = {};
    try {
        ret.gainsHist = gainsHist(transactions);
        const ks = Object.keys(ret.gainsHist).sort();
        ret.gains = ret.gainsHist[ks[ks.length - 1]] || 0;
        ret.gainsHist[Date.now()] = ret.gains;
    } catch (e) {
        console.error("getAccountGains:", e);
        ret.gains = gains(transactions);
    }
    return ret;
}

module.exports = { gainsHist, gains, getAccountGains };
