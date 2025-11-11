const express = require("express");
let router = express.Router();

const globals = require("../../globals");
const Axios = require("axios");
const https = require("https");
const debug = require("debug")("frontend:strategy:preview");
const axios = Axios.create({
    baseURL: globals.strategy_server_url,
    validateStatus: () => true,
    httpsAgent: new https.Agent({
        rejectUnauthorized: false
    }),
});

/// this is just a proxy

// submit timeline request
router.post("/new", async (req, res) => {
    /*
    req.body = {
        enterprise: false,
        buyCondition: "condition expr",
        sellCondition: "condition expr",
        buyQuantity: 5,
        sellQuantity: 5,
        buyUnit: "shares",
        sellUnit: "shares",
        symbol: "APPL",
        symbolType: "equity" || "coin",
    }
    */

    /*
    req.body = {
        conditions: ["buy", "sell"],
    }
    */

    // request simulation from strategy server
    axios.post("/timeline/parse", req.body)
        .then(ret => {
            debug("/new: %s", JSON.stringify(ret.data));
            res.status(ret.status).json(ret.data);
        })
        .catch(error => res.status(500)
            .send("Strategy Server Communication error: " + error.toString()));

});


// get results of the job
router.get("/get/:id", async (req, res) =>
    axios.get(`/timeline/get/${req.params.id}`)
        .then(ret => res.status(ret.status).json(changeFormat(ret.data)))
        .catch(error => res.status(500)
            .send("Strategy Server Communication error: " + error.toString()))
);

module.exports = router;


// remove duplicate entries (ie - if price didn't change between 2 timestamps, delete the second one)
function tlRemoveDups(tl) {
    const ks = Object.keys(tl).sort();
    let prev = tl[ks[0]];
    for (let i = 1; i < ks.length; i++)
        if (tl[ks[i]] == prev)
            delete tl[ks[i]];
        else
            prev = tl[ks[i]];
    return tl;
}
function tlDeleteHalf(tl) {
    const ret = {};
    const ks = Object.keys(tl).sort();
    for (let i = 0; i < ks.length; i++)
        if (i % 2 == 0)
            ret[ks[i]] = tl[ks[i]];
    
    return ret;
}

// reduce complexity and format data to be easier to graph
function changeFormat(data) {
    try {
        if (data == "error" || data == null)
            return data;
        if (typeof data != "object")
            data = JSON.parse(data);
    } catch (e) {
        debug("preview change format error: ", e);
        debug("data: ", data);
        return data;
    }

    data.prices = tlRemoveDups(data.prices);

    let ret = {
        ts: data.timestamp || data.timestamps || Date.now(),
        prices: tlDeleteHalf(data.prices),
    };

    // generate gains history
    try {
        ret.gains = gainsHist(symCycTransFromTl(data));
        Object.keys(ret.gains).forEach(k => {
            if (!ret.gains[k] && ret.gains[k] != 0)
                delete ret.gains[k];
        });
        //console.log(ret.gains);

    } catch (e) { debug(e); }

    /*
    // 1week gains
    try {
        
        ret.strategyPercentGain = 100 * gains(symCycTransFromTl(data), data.prices);
        const ks = Object.keys(data.prices).sort();

        // idk why I waste my time doing binary search but here it is /shrug
        const bs_closest = (arr, val) => {
            let l = 0, r = arr.length - 1;
            let pts = [];

            // binary search for value
            while (l <= r) {
                const m = Math.floor((l + r) / 2);
                pts.push(arr[m])
                if (arr[m] < val)
                    l = m + 1;
                else if (arr[m] > val)
                    r = m - 1;
                else
                    return val;
            }

            let min_i = 0, min_val = pts[0] || arr[0];
            // return closest node
            pts.forEach((n, i) => {
                const v = Math.abs(val - n);
                if (v < min_val) {
                    min_i = i;
                    min_val = v;
                }
            });

            return pts[min_i] || pts[0] || arr[0];

        };

        const weekAgoTs = bs_closest(ks, Date.now() - 7 * 24 * 60 * 60 * 1000);
        ret.marketPercentGain = 100 * (data.prices[ks[ks.length - 1]] - data.prices[ks[weekAgoTs]])
            / data.prices[ks[ks.length - 1]];

    } catch (e) { debug(e); }
    */

    /*
    ret.resolutions = (data.timelines[0].state.resolutions || []).map(r => ({
        command: "" + r.command, resources: r.resources,
    })).concat((data.timelines[1].state.resolutions || []).map(r => ({
        command: "" + r.command, resources: r.resources,
    })));
    */

    ret.warns = (data.timelines[0].state.warn || [])
        .concat(data.timelines[1].state.warn || []);

    return ret;
}


// convert timelines into a transaction history
function symCycTransFromTl(tl) {
    const start = Date.now();
    debug("start convert to transactions");
    const prices = tl.prices;
    const buyTl = tl.timelines[0].bool;
    const sellTl = tl.timelines[1].bool;
    const buyTlKeys = Object.keys(buyTl).sort().filter(k => buyTl[k]);
    const sellTlKeys = Object.keys(sellTl).sort().filter(k => sellTl[k]);
    let isBuy = true;
    let curTs = 0;
    let ret = [];
    debug("Map+filter keys", Date.now() - start);

    let price_i = 0;
    function generateTransaction(ts, isBuy) {
        function getPrice(ts) {
            const price_tss = Object.keys(prices).sort();
            for (; price_i < price_tss.length; price_i++)
                if (price_tss[price_i] > ts)
                    return prices[price_tss[--price_i] || price_tss[0]];
            
            // pull latest price ://
            return prices[price_tss[price_tss.length - 1]]
        }

        //
        return {
            timeOfDay: ts,
            pricePerShare: getPrice(ts),
            numShares: 1,
            isBuy: isBuy,
        };
    }

    let ts = 0;
    let buy_i = 0, sell_i = 0;
    while (ts != undefined) {
        // find next buy/sell
        if (isBuy) {
            while (buyTlKeys[buy_i] && buyTlKeys[buy_i++] < curTs)
                buy_i++;
            ts = buyTlKeys[buy_i];
        } else {
            while (sellTlKeys[sell_i] && sellTlKeys[sell_i] < curTs)
                sell_i++;
            ts = sellTlKeys[sell_i];
        }

        // perform buy/sell
        if (ts) {
            ret.push(generateTransaction(ts, isBuy));
            isBuy = !isBuy;
            curTs = ts;
        }

    }
    debug("end convert to transactions ", Date.now() - start);
    return ret;

}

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


    /*
        - this is to accomodate frontend
        - in future, use price change plot to show gains as we hold it
        - remove duplicates
        - on value change make value one ms before = previous value
    */
    const ks = Object.keys(ret).sort();
    let prev = ret[ks[0]];
    for (const ts of ks)
        if (ret[ts] == prev) {
            delete ret[ts];
        } else {
            // use prev at value change point
            ret[ts - 1] = prev;
            prev = ret[ts];
        }


    return ret;
}

//
function gains(transactions, priceHist) {
    if (!transactions.length)
        return 0;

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

    if (balance) {
        // currently holding, need to use live price
        const ks = Object.keys(priceHist).sort();
        const pricePerShare = priceHist[ks[ks.length - 1]]
            || transactions[transactions.length - 1].pricePerShare;
        return (balance * pricePerShare + funds) / pricePerShare;
    } else {
        // because they stopped holding it the profit ratio
        // isn't affected by price fluctuations
        return funds / transactions[transactions.length - 1].pricePerShare;
    }

}
