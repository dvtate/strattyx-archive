``


const express = require("express");
const router = express.Router();
const parse = require("../parse/parse");
const optimize = require("../parse/optimize_condition");
const toNl = require("../parse/to_nl");
const pp = require("../parse/preprocessor");

// easier than doing lexically
router.get("/check", async (req, res) => {
    //req.query.condition = "now \"2019-8-1\" date >";

    console.log("syntax-checking: ", req.query.condition);
    try {

        if (!req.query.condition.length)
            return res.send("0");

        // preprocess strategy for storage
        req.query.condition = pp.store(decodeURIComponent(req.query.condition));

        //
        const base_syn_check = parse(req.query.condition);
        const optimized = await optimize(req.query.condition);
        
        // avoid promise.all to maximize cacheing
        await base_syn_check;
        try {
            await parse(optimized);
        } catch (e) {
            console.error("optimized error:", e);
            return res.send(req.query.condition);
        }
        res.send(optimized);
    } catch (e) {
        console.error(e);
        res.send("error");
    }
});

router.get("/optimize", (req, res) => {
    optimize(pp.store(decodeURIComponent(req.query.condition)))
        .then(r => res.send(r))
        .catch(e => {
            console.error("/optimize:", e);
            res.send(e);
        });
});

router.post("/optimize", (req, res) => {
    optimize(pp.store(decodeURIComponent(req.body.expression || req.body.condition || req.query.condition)))
        .then(r => res.send(r))
        .catch(e => {
            console.error("/optimize:", e);
            res.send(e);
        });
});

router.get("/nl", (req, res) => {
    toNl(decodeURIComponent(req.query.condition))
        .then(r => { res.send(JSON.stringify(r.toString())); console.log("nl:", r); })
        .catch(e => {
            console.error("/nl:", e);
            res.send(e);
        });
});

router.post("/nl", (req, res) => {
    toNl(decodeURIComponent(req.body.expression || req.body.condition || req.query.condition))
        .then(r => { res.send(JSON.stringify(r.toString())); console.log("nl:", r); })
        .catch(e => {
            console.error("/nl:", e);
            res.send(e);
        });
});

// analyze strategy contents in order to provide optimal support
router.post("/warmup/:strategyId", require("./warmup").firstTime);
router.post("/update/:strategyId", require("./warmup").refresh);

module.exports = router;
