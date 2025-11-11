// this file is for the express server running api endpoints that interface with the frontend

const express = require("express");


const parse = require("../parse/timeline_parse");
const stockData = require("../data/stock_data");
const coinPricing = require("../data/forex");
const optimize = require("../parse/optimize_condition");
const pp = require("../parse/preprocessor")

const router = express.Router();


let uid = 0;
let results = { };

// prevent memory leak
function manageCache(){
    // if strategy takes 10mins to process this could cause problems
    for (const e in results)
        if (Date.now() - results[e].timestamp > 10 * 60 * 60 * 1000)
            delete results[e];
}

// periodically delete old elements
// setInterval(manageCache, 1000 * 60 * 60 * 6);

router.post("/parse", (req, res) => {

    console.log("received timeline request");

    // used to generate processing time for condition
    let timer = process.hrtime();
    const timeChange = t => {
        const time = process.hrtime(t);
        const ns_per_s = 1e9;
        return (time[0] * ns_per_s + time[1]) / ns_per_s;
    };

    // conditions: req.body.conditions []
    // symbol: req.body.symbol
    // symbolType: req.body.symbolType "crypto", "equity"
    // period: req.body.period
    //     undefined || [] => 1 week ago - current date
    //     121321 || [12123] => period ago - current date
    //     [1213, 21312] => 1213 - 21312

    // generate period
    let period;
    // past week's

    if (typeof req.body.period == "number")
        period = [ Date.now() - req.body.period, Date.now() ];

    else if (!req.body.period || !req.body.period.length || req.body.period.length > 2)
        period = [
            Date.now() - (7 * 24 * 60 * 60 * 1000), // one week ago
            Date.now(),
        ];
    // given duration
    else if (req.body.period.length == 1)
        period = [
            Date.now() - req.body.period[0],
            Date.now()
        ];
    // given range
    else if (req.body.period.length == 2)
        period = req.body.period;
    else
        period = [
            Date.now() - (7 * 24 * 60 * 60 * 1000), // one week ago
            Date.now(),
        ];

    // assign case id
    const id = uid++;
    results[id] = { timestamp: Date.now() };
    res.json(id);

    // timeline parse it and if it fails give a warning
    async function parseCond(c) {
        try {
            return await parse(pp.tl(c), period);
        } catch (e) {
            return {
                bool: {},
                state: {
                    warn: [ "backtest errored, condition potentially invalid!" ],
                    stack: [], period: period, resolutions: [],
                }
            };
        }
    }

    let timeline_reqs = req.body.conditions.map(parseCond);

    // bool timlines
    Promise.all(timeline_reqs)
        .then(tls => {

            results[id].timelines = tls;
            console.log("generated timeline...", timeChange(timer));
        }).catch(e => {
            console.error("timeline preview api error(cond): ", e);

            if (results[id].errors)
                results[id].errors.push(e);
            else
                results[id].errors = [ e ];
        });

    // price hist
    const module = req.body.symbolType == "crypto" ? coinPricing : stockData;

    module.historicData(req.body.symbol)
        .then(hist => {
            results[id].prices = hist.price;
            console.log("generated price hist...", timeChange(timer));
        })
        .catch(e => {
            console.error("timeline preview api error(price): ", e);
            if (results[id].errors)
                results[id].errors.push(e);
            else
                results[id].errors = [ e ];
        });

    console.log("started generating request...", timeChange(timer));
});

// retrieve results of a job
router.get("/get/:id", (req, res) => {
    let result = results[req.params.id] || null;
    if (!result || (result.timelines && result.prices))
        return res.json(result);

    // there was an error and the process will never finish
    if (result.errors)
        return res.send("error");

    // the process hasn't finished yet
    res.send("processing");

});

module.exports = router;
