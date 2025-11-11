

/// go through all active strategies in db
/// process each one
/// perform actions if condition met
const globals = require("../globals");

const db = require("../db");
const processStrategy = require("./process_strategy");
const cache = require("../data/cache");


async function chron() {
    let timer = process.hrtime();
    const timeChange = t => {
        const time = process.hrtime(t);
        const ns_per_s = 1e9;
        return (time[0] * ns_per_s + time[1]) / ns_per_s;
    };

    // get all strategys from db
    process.stdout.write("pulling strategies from db... ");

    // TODO: only select what we need
    let strategies = await db.queryProm(`SELECT * FROM strategies 
        WHERE endTs > ? AND startTs < ? AND 
        accountId NOT IN (
            SELECT accountId FROM accounts WHERE brokerId IN (
                SELECT brokerId FROM brokers WHERE error=1));`,
        [ Date.now(), Date.now() ], true);
    
    const db_pull_ts = timeChange(timer);
    console.log(db_pull_ts, 's');
    console.log("processing strategies... ");
    let strat_proms = strategies.map(s => processStrategy(s).catch(e => {
        console.error("chron: strategy error", e, s);
        return null;
    }));

    await Promise.all(strat_proms);
    const proc_strat_ts = timeChange(timer);
    console.log("processed strategies", proc_strat_ts - db_pull_ts, 's');

    const procTime = timeChange(timer);
    console.log(`${(new Date()).toISOString()} ::::: Processed ${strategies.length
        } strategies in ${procTime} seconds :::::`);

    globals.last_proc_ts = Date.now(); // probably not needed anymore

    // precache then process strategies
    setTimeout(() => {
        process.stdout.write("pre-cacheing required content...");
        let timer = process.hrtime();
        cache.preCache().then(() => {
            console.log(timeChange(timer), 's');
            chron();
        }).catch(e => {
            console.error(e);
            chron();
        });
    }, globals.chron_interval - procTime);
    // setTimeout(chron, globals.chron_interval + 30 + 2 * proc_time);
}

module.exports = chron;

// reset cache Daily
// setTimeout(process.exit, 24 * 60 * 60 * 1000); // forever.js will restart us
