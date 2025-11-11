const db = require("../db");

module.exports.cmds = {
    "av_sectors" : async state => {
        const time = state.stack.pop();
        const ret = await db.queryProm("SELECT ? FROM sectors ORDER BY ts LIMIT 1;", [ time ], true)
        console.log(ret);
        state.stack.push(ret[Object.keys(ret)[0]]);
    },
};

module.exports.timeline = {
    "av_sectors" : {
        action: async (args, state, ts) => {
            if (args[0].type != "value")
                throw Error("invalid type passed to av_sectors._timeline: " + args[0].type);
            

            const tl = await db.queryProm(
                "SELECT ts, ? FROM sectors ORDER BY ts WHERE ts > ?;",
                [ args[0].value, state.period[0] ], true);
            
            console.log(tl);

            let ret = {};
            for (const pt in tl)
                ret[pt.ts] = pt[args[0].value];

            console.log(ret);

            return ret;
        },
        in : 1, out : 1, dynamic: true,
    },
    args: [
        {
            name: "Interval",
            type: "string",
            reccomendations: ["realtime", "1day", "5day", "1month", "3month", "ytd", "1year", "3year", "5year", "10year"]
        },
    ],
    nl: (args, nl_args) => `${nl_args[0]} sector price change`,
    template: "{{0}} sector price change",
};


module.exports.meta = {
    "av_sectors" : {
        in: 1, out: 1, dynamic: true,
        title: "Sectors",
        subtitle: "Price change for all Sectors",
        params: {
            "Interval" : {
                type: "string",
                input: {
                    type: "dropdown",
                    options: {
                        "Realtime" : "realtime",
                        "1 day" : "1day",
                        "5 day" : "5day",
                        "1 month" : "1month",
                        "3 month" : "3month",
                        "Year-to-Date" : "ytd",
                        "1 year" : "1year",
                        "3 year" : "3year",
                        "5 year" : "5year",
                        "10 year" : "10year"
                    },
                },
            },
        },
        template: "{{Interval}} Sectors",
        syntax: "{{Interval}} av_sectors",
        category: "Rates",
        returns: "object",
    },

    " sector_price_change" : {
        in: 1, out: 1, dynamic: true,
        title: "Sector Price Change",
        subtitle: "Gives the requested sector price change in percent",
        params: {
            "Sector" : {
                type: "string",
                input: {
                    type: "dropdown",
                    options: {
                        "Consumer Staples" : "Consumer Staples",
                        "Communication Services" : "Communication Services",
                        "Industrials" : "Industrials",
                        "Utilities" : "Utilities", 
                        "Real Estate" : "Real Estate", 
                        "Health Care" : "Health Care", 
                        "Financials" : "Financials", 
                        "Consumer Discretionary" : "Consumer Discretionary", 
                        "Materials" : "Materials", 
                        "Information Technology" : "Information Technology", 
                        "Energy" : "Energy"
                    },
                },
            },
            "Interval" : {
                type: "string",
                input: {
                    type: "dropdown",
                    options: {
                        "Live" : "realtime",
                        "1 day" : "1day",
                        "5 day" : "5day",
                        "1 month" : "1month",
                        "3 month" : "3month",
                        "Year-to-Date" : "ytd",
                        "1 year" : "1year",
                        "3 year" : "3year",
                        "5 year" : "5year",
                        "10 year" : "10year"
                    },
                },
            },
        },
        template: "{{Sector}} {{Interval}} Sector Price Change",
        syntax: "{{Interval}} av_sectors {{Sector}} dot",
        category: "Rates",
        returns: "number",
    }    
};