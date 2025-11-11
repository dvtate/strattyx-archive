const cmds = require("../cmds").cmds;

// using a command line argument parser as my tokenizer as it does what's needed
//const splitargs = require("splitargs");
const strtok = require("./tokenizer");
const globals = require("../globals");
const specialTokens = require("./tokens/tokens");

let cache = {
    /*
    "condition expression" : {
        ts: date when cached,
        result: return value
    }
    */
};

setInterval(function cleanCache(){
    for (const cond in cache)
        if (Date.now() - cache[cond].ts > globals.cache_period)
            delete cache[cond];

}, 2 * 60 * 60 * 1000);


async function parse(cond, options) {
    if (!options)
        options = {};
    cond = cond.trim();
    if (!cond.length)
        return {
            bool: false,
            state: { stack: [], resolutions: [], options: options }
        };

    // check cache
    if (cache[cond] && !options.noCache
        && Date.now() - cache[cond].ts < globals.cache_period) {
        console.log("used cached parse() result");
        return cache[cond].result;
    }
    let state = {
        stack: [ ],
        resolutions: [ ],
        options: options
    };

    const tokens = strtok(cond).map(t => t.trim()).filter(t => t.length);
    //console.log("tokens: ", tokens);

    for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        const timer = process.hrtime();

        // operator
        if (cmds[t]) {
            try { // call operator
                await cmds[t](state);
            } catch (e) {
                console.error(`operator error(${t})`, e);
                // something wrong... try and figure it out, then notify user... ?
                throw e;
            }

        // special token (O(N) lookup compared to O(1) for cmds[])
        // for token patterns (ie - ?{expr}, $vars, etc.)
        } else if (specialTokens.call(t, state, false)) {
            // action handled by .call

        // literal
        } else if (t) {
            try {
                state.stack.push(JSON.parse(t));
            } catch (e) {
                console.error(`literal error(${t})`, e);
                throw e;
            }
        }

        // command was kinda slow ...
        const tc = timeChange(timer);
        if (tc > 0.05)
            console.log(t, tc, 's');
    }

    const ret = state.stack[state.stack.length - 1];

    // news command doesnt push to state.resolutions so we need to update it manually
    if (ret instanceof Array && ret.length && ret[0].meta)
        state.resolutions.push({
            command: [ tokens[tokens.length - 1] ],
            resources: ret.map(a => ({
                link: a.meta.link || (a.meta ? JSON.stringify(a.meta) : false) || "source lost",
                title: a.meta.title,
                relevance: a.text
            })).filter(a => a.link || a.relevance),
        });

    cache[cond] = {
        ts: Date.now(),
        result: {
            bool: ret instanceof Array ? ret.length : !!ret,
            state: state,
        },
    };

    return cache[cond].result;
}

function timeChange(timer) {
    const time = process.hrtime(timer);
    const ns_per_s = 1e9;
    return (time[0] * ns_per_s + time[1]) / ns_per_s;
}

module.exports = parse;
module.exports.parse = parse;