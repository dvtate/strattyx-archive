const globals = require("../globals");
const date = require("./date");
const av = require("../data/cached_alphavantage");


// change this pls...

// prevent duplication
async function basic_rt_ma(state, maType) {
    const options = state.stack.pop();
    const period = state.stack.pop();

    if (typeof options != "object")
        options = { symbol: options };

    const obj = {
        function: maType,
        interval: options.interval || "daily",
        series_type: options.series_type || options.type
            || (maType == "RSI" ? "open": "close"),
        symbol: options.symbol,
        time_period: period
    };

    const resp = await av.get(obj);
    console.log(Object.keys(resp));
    let series = resp.data;
    const ks = Object.keys(series);

    state.stack.push(JSON.parse( // AlphaVantage is retarded and gives number as string?!
        // pull value at desired time ; get moving average number
        series[ks[ks.length - 1 - (options.past || 0)]][maType]));

}

async function tl_ma(args, state, ts, maType) {
    // AlphaVantage data only goes so far back
    // should decide when we need to warn user
    // also maybe need to adjust api call for longer periods

    const options = args[0];
    const period = args[1];

    if (typeof options != "object")
        options = { symbol: options };

    const obj = {
        function: maType, 
        time_period: period, 
        symbol: options.symbol,
        interval: options.interval || "daily",
        series_type: options.series_type || options.type || "close",
    };

    // prevent NaN
    if (!options.past)
        options.past = 0;

    //
    let resp;
    try {
        resp = await av.get(obj);
    } catch (e) {
        state.warn.push("failed to get historic moving average data (maybe bad symbol)");
    }
    let series = resp.data;
    let ks = Object.keys(series);

    // av weird format
    ks.forEach(k => series[k] = series[k][maType])

    // just in case
    ks = ks.sort();

    let ret = {};

    // we have to shift everything over by options.past elements since
    // they're doing a lookback

    // value would have gone to: ks[options.past]
    ret.start = { type: "value", value: series[ks[0]] };

    for (let i = options.past + 1; i < ks.length; i++)
        ret[Date.parse(ks[i])] = {
            type: "value",
            value: JSON.parse(series[ks[i - options.past]][maType]),
            ts: Date.parse(ks[i])
        };

    //
    ret = ret.filter(k =>
        Date.parse(k) > state.period[0] && Date.parse(k) < state.period[1]);

    return ret;
}


function nl_ma(args, nl_args, maType) {
    const obj = nl_args[0];
    const type = obj.series_type || obj.type || "close";
    const interval = obj.interval || "daily";

    let timeStr = "now";
    if (obj.past)
        timeStr = date.intervalString((obj.past || 0)
            * date.genDate(interval)) + ' ago';
    return `${interval} ${type} ${maType} for ${obj.symbol} ${timeStr}`;
}

const ma_args = [
    {
        name: "options",
        type: "object",
        object: {
            interval: {
                type: "string",
                name: "period of time between datapoints",
                reccomendations: ["1min", "5min", "15min", "30min", "60min", "daily", "weekly", "monthly"],
            },
            type: {
                type: "string",
                name: "price type to use",
                reccomendations: ["close","open","high","low"],
            }, symbol: {
                type: "string",
                name: "equity symbol",
                required: true,
            }, past: {
                name: "index, use data from this number of <intervals> ago",
                //description: "how many <interval>s of time in the past (0 for live)",
                type: "number,int",
            }
        }
    }, {
        name: "period",
        description: "how many <interval>s of data will be used in calculation",
        type: "number,int",
    }
];

const ma_options = {
    interval: {
        type: "string",
        name: "period of time between datapoints",
        reccomendations: ["1min", "5min", "15min", "30min", "60min", "daily", "weekly", "monthly"],
    },
    type: {
        type: "string",
        name: "price type to use",
        reccomendations: ["close","open","high","low"],
    }, symbol: {
        type: "string",
        name: "equity symbol",
        required: true,
    }, past: {
        name: "index, use data from this number of <intervals> ago",
        //description: "how many <interval>s of time in the past (0 for live)",
        type: "number,int",
    }
};


/*
general command format
<period> {interval: <interval>} av_*

*/
module.exports.cmds = {
    "av_sma" : async state => await basic_rt_ma(state, "SMA"),
    "av_ema" : async state => await basic_rt_ma(state, "EMA"),
    "av_dema" : async state => await basic_rt_ma(state, "DEMA"),
    "av_tema" : async state => await basic_rt_ma(state, "TEMA"),
    "av_rsi" : async state => await basic_rt_ma(state, "RSI"),

    // interval [1min, 5min, 15min, 30min, 60min, daily, weekly, monthly]
    // type [high,low,open,close]
    // symbol

    // period (# datapoints in avg)
    // index 0 for live, positive to look into past

    // <period> {interval:<interval>, series_type:<type>, symbol: <symbol>, past: <index>} av_sma

};


module.exports.timeline = {
    "av_sma" : {
        action: async (args, state, ts) => await tl_ma(args, state, ts, "SMA"),
        in: 2, out: 1, dynamic: true, args: ma_args, options: ma_options,
        nl: (args, nl_args) => nl_ma(args, nl_args, "Simple Moving Average"),
        template: "{{1}} SMA",
    },
    "av_ema" : {
        action: async (args, state, ts) => await tl_ma(args, state, ts, "EMA"),
        in: 2, out: 1, dynamic: true, args: ma_args, options: ma_options,
        nl: (args, nl_args) => nl_ma(args, nl_args, "Exponential Moving Average"),
        template: "{{1}} EMA",
    },
    "av_dema" : {
        action: async (args, state, ts) => await tl_ma(args, state, ts, "DEMA"),
        in: 2, out: 1, dynamic: true, args: ma_args, options: ma_options,
        nl: (args, nl_args) => nl_ma(args, nl_args, "Double Exponential Moving Average"),
        template: "{{1}} DEMA",
    },
    "av_tema" : {
        action: async (args, state, ts) => await tl_ma(args, state, ts, "TEMA"),
        in: 2, out: 1, dynamic: true, args: ma_args, options: ma_options,
        nl: (args, nl_args) => nl_ma(args, nl_args, "Triple Exponential Moving Average"),
        template: "{{1}} TEMA",
    },
    "av_rsi" : {
        action: async (args, state, ts) => await tl_ma(args, state, ts, "RSI"),
        in: 2, out: 1, dynamic: true, args: ma_args, options: ma_options,
        nl: (args, nl_args) => nl_ma(args, nl_args, "Relative Strength Index"),
        template: "{{1}} RSI",
    },
};



function ma_meta(ma_cmd, ma_name) {
    ret = {
        title: ma_cmd,
        subtitle: ma_name,
        in: 2, out: 1, dynamic: true,
        nl: (args, nl_args) => nl_ma(args, nl_args, ma_name),
        params: {
            "Period" : {
                tooltip: "number of days to lookback",
                type: "number",
                input: {
                    type: "number", 
                    constraints: [
                        "positive",
                        "integer"
                    ],
                },
            },
            "Symbol" : {
                tooltip: "symbol for equity",
                type: "string",
                input: {
                    type: "text",
                    constraints: [ "not empty", "equity symbol", "t-lowercase" ]
                }
            }
        },
        category: "Technical Indicators",
        template: `{{Symbol}} ${ma_cmd} {{Period}} days`,
        syntax: `{{Period}} {{Symbol}} av_${ma_cmd.toLowerCase()}`,
        returns: "number",
        tests: [0.001, 99.99], 
    };
    return ret;
}


module.exports.meta = {
    "av_sma" : ma_meta("SMA", "Simple Moving Average"),
    "av_ema" : ma_meta("EMA", "Exponential Moving Average"),
    "av_dema" : ma_meta("DEMA", "Double Exponential Moving Average"),
    "av_tema" : ma_meta("TEMA", "Triple Exponential Moving Average"),
    "av_rsi": ma_meta("RSI", "Relative Strength Index"),
};