


const processStrategy = require("../chron/process_strategy");
const db = require("../db");
const debug = require("debug")("strategy:api:trigger");


module.exports = async (req, res) => {
    if (!req.body || !req.body.strategies || !req.body.strategies.length)
        return res.status(400).send("nothing to do");

    debug("triggering %d strategies", req.body.strategies.length);
    let timer = process.hrtime();
    const timeChange = t => {
        const time = process.hrtime(t);
        const ns_per_s = 1e9;
        return (time[0] * ns_per_s + time[1]) / ns_per_s;
    };
    
    const strategies = await db.queryProm(`SELECT * FROM strategies WHERE strategyId IN (?)`, [ req.body.strategies ], true);
    
    let strat_proms = strategies.map(s => processStrategy(s).catch(e => {
        console.error("chron: strategy error", e, s);
        return null;
    }));
    
    const ret = await Promise.all(strategies);

    debug("triggered %d strategies in %d seconds", req.body.strategies.length, timeChange(timer));
};