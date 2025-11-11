const cmds = require("../cmds").timeline;
const specialTokens = require("./tokens/tokens");

const tokenize = require("./tokenizer");


function getTsValue(stackObj, ts, a_i, i) {
    if (!stackObj)
        return undefined;
    // value at timestamp
    if (stackObj[ts]) {
        //stackObj[ts].ts = ts;
        return stackObj[ts];
    }

    // default value (wasn't found)
    if (stackObj["default"]) {
        //stackObj["default"].ts = ts;
        return stackObj["default"];
    }

    // const expr
    if (stackObj['*']) {
        //stackObj['*'].ts = ts;
        return stackObj['*'];
    }

    const keys = Object.keys(stackObj);

    if (!a_i || i == undefined) 
        throw Error("no arg_i...");

    for (; a_i[i] < keys.length; a_i[i]++)
        if (keys[a_i[i]] < ts || keys[a_i] === 'start') {
            let ret = stackObj[keys[--a_i[i]]];
            //ret.ts = ts;
            return ret;
        }
    
    /*
    for (let i = 0; i < keys.length; i++)
        if (keys[i] < ts || keys[i] === 'start')
            return stackObj[keys[i]];
    */
    let ret = stackObj[keys[keys.length - 1]]
    //ret.ts = ts;
    return ret;
}


function tlRemoveDups(tl, ks) {
    if (!ks)
        ks = Object.keys(tl).sort();
    let prev = tl[ks[0]];
    for (let i = 1; i < ks.length; i++)
        if (tl[ks[i]].value == prev.value)
            delete tl[ks[i]];
        else
            prev = tl[ks[i]];
    return tl;
}

// put keys in chronological order
function argsSortKeys(args, period) {
    return args.map(arg => {
        // sort in chronological order
        const keys = Object.keys(arg).sort((a, b) =>
            a === "start" ? -1
                : b === "start" ? 1
                    : a - b
        );
        let ret = {};
        console.log(`sortkeys: keys[0]=${keys[0]}; keys[-1]=${keys[keys.length - 1]}`);
        if (keys[0] === "start") {
            ret[period[0]] = arg["start"];
            keys.shift();
        } else if (keys[keys.length - 1] === "start") {
            ret[period[0]] = arg["start"];
            keys.pop();
        }
        
        keys.forEach(k => ret[k] = arg[k]);

        return tlRemoveDups(ret, keys);
    });
}

//
const util = require("../cmds/util");
function objMapBool(obj) {
    //console.log(obj);
    const ret = {};
    for (const key in obj)
        ret[key] = util.tlTruthy(obj[key]);
    return ret;
}

module.exports = async (cond, period, user, options) => {
    if (!options)
        options = {};

    let state = {
        stack: options.stack || [],
        period: period,
        user: user,
        resolutions: options.resolutions || [ ],
        warn: options.warn || [ ],
    };

    //cond = tlpp(cond);
    cond = cond.trim();
    if (!cond.length) {
        state.warn.push("condition is always false")
        return {
            bool: { '*' : false },
            state: state,
        }
    }
    const tokens = tokenize(cond).map(t => t.trim()).filter(t => t.length);
    console.log(tokens);
    for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i].trim();
        // console.log(t);
        // operator
        if (cmds[t]) {
            try { // call operator
                const start = Date.now();
                const cmd = cmds[t];

                let ret = {};

                // generate args array
                let args = Array(cmd.in);
                for (let i = 0; i < cmd.in; i++)
                    args[i] = state.stack.pop();

                // takes no args
                if (args.length == 0)
                    ret = await cmd.action([], state, "start");

                let timestamps = new Set();

                // put keys in chronological order

                args = argsSortKeys(args, state.period);
                console.log("arguments to parse:", args.map(a => Object.keys(a).length));

                if (cmd.tlAction) {
                    ret = await cmd.tlAction(args, state);

                } else {
                    
                    // populate return value stack
                    // performance could be improved by processing different components simultaneously
                    //      TODO: use multiprocessing.Pool.map
                    for (let arg_i = 0; arg_i < args.length; arg_i++) {
                        const arg = args[arg_i];
                        const args_ts_i = new Array(args.length).fill(0);
                        for (const ts in arg)
                            if (!ret[ts] && !timestamps.has(ts)) {
                                timestamps.add(ts);
                                const arg_map = args.map((a, i) => 
                                    getTsValue(a, ts, args_ts_i, i));
                                if (!arg_map.some(a => !a)) {
                                    let out = await cmd.action(arg_map, state, ts);
                                    for (const v in out)
                                        ret[v] = out[v];
                                } // else console.log("wtf", { arg_map });
                            
                            }
                    }
                }

                // remove undefined keys
                ret = JSON.parse(JSON.stringify(ret));
                //console.log("cmd_ret", ret);
                // only constant expressions can use star timestamp
                const const_expr = Object.keys(ret).length == 1;
                if (!const_expr)
                    delete ret['*'];

                // no return value here
                if (Object.keys(ret).length != 0)
                    state.stack.push(ret);
                
                console.log(`timeline: ${t} ${Date.now() - start} ms`);
            } catch (e) {
                console.error(`timeline: operator error(${t})`, e);
                // something wrong... try and figure it out and/or notify user... ?
                throw e;
            }

        // special token
        } else if (specialTokens.call(t, state, true)) {
            // action handled by .call

        // literal
        } else if (t) {
            try {
                state.stack.push({ '*' : {
                    type: "value",
                    value: JSON.parse(t),
                    ts: "*"
                }});
            } catch (e) {
                console.error(`timeline: literal error(${t})`, e);
                throw e;
            }
        }
        //console.log("stack:", state.stack);
    }

    // only unique warnings
    let warns = {};
    state.warn.forEach(w => warns[w] = true);
    state.warn = Object.keys(warns);

    return {
        bool: objMapBool(state.stack[state.stack.length - 1]),
        state: state,
    };
};
