const sdata = require("../data/stock_data");
const forex = require("../data/forex");

module.exports.cmds = {
    "price" : async state => {
        const symbol = state.stack.pop();
        const ts = state.stack.pop();
        const quote = await sdata.historicQuote(symbol, ts);
        state.stack.push(Number(quote.price || quote.close || quote.open));
    },
    "exchange" : async state => {
        const symbol = state.stack.pop();
        const ts = state.stack.pop();
        const quote = await forex.historicQuote(symbol, ts);
        state.stack.push(Number(quote.price || quote.close || quote.open));
    },
    "quote_crypto" : async state => {
        const symbol = state.stack.pop();
        const ts = state.stack.pop();
        state.stack.push(await forex.historicQuote(symbol, ts));
    },
    "quote_equity" : async state => {
        const symbol = state.stack.pop();
        const ts = state.stack.pop();
        state.stack.push(await sdata.historicQuote(symbol, ts));
    },
};

module.exports.timeline = {
    "price" : {
        action: async (args, state, ts) => {
            if (args[0].type != "value")
                throw Error("Wrong type passed to _timeline.price");

            // likely result of constant expr
            if (args[1].type == "value") {
                try {

                    const price = await sdata.historicQuote(args[0].value, args[1].value);
                    return {
                        [ ts ] : {
                            type: "value",
                            value: Number(price.price || price.close || price.open),
                            ts: ts,
                        }
                    };
                } catch (e) {
                    console.error(e);
                    state.warn.push("failed to get price for " + args[0].value);
                    return { [ ts ] : {
                        type: "value",
                        value: NaN,
                        ts: ts,
                    }};
                }
            }

            // date given is a range
            let s = [Date.now()];
            // todo: check for warn conditions
            const hist = await sdata.historicData(args[0].value);
            console.log("fetch price history: ", Date.now() - s.pop());
            s.push(Date.now());

            const lookback = state.period[1] - args[1].value[1];

            //
            const ret = {};
            let keys = Object.keys(hist.price)
                .filter(k => k > args[1].value[0] && k < args[1].value[1])
                .sort();
            console.log("sort keys: ", Date.now() - s.pop());
            s.push(Date.now());
    
            for (let i = 0; i < keys.length; i++)
                ret[Number(keys[i]) + lookback] = {
                    type:"value",
                    value: Number(hist.price[keys[i]]),
                    ts: keys[i],
                };

            if (!Object.keys(ret).length)
                return { [ts] : {
                    type: "value",
                    value: NaN,
                    ts: ts,
                }};
            console.log("map keys: ", Date.now() - s.pop());
            return ret;
        },
        in : 2, out: 1, static: true,
        args: [
            {
                name: "Symbol",
                type: "string",
                description: "name of the equity you would like to quote",
            },
            {
                name: "Timestamp",
                type: "number,date",
                description: "point in time to quote from",
            }
        ],
        nl: (args, nl_args) => `Price of ${(nl_args[0] || args[0]).toUpperCase()} ${nl_args[1] || args[1]}`,
        template: "Price of {{0}} from {{1}}",
    },
    "exchange" : {
        action: async (args, state, ts) => {
            if (args[0].type != "value")
                throw Error("Wrong type passed to _timeline.exchange");

            // likely result of constant expr
            if (args[1].type == "value") {
                const q = await forex.historicQuote(args[0].value, args[1].value);
                return {
                    [ ts ] : {
                        type: "value",
                        value: Number(q.price || q.close || q.open),
                        ts: ts,
                    }
                };
            }

            // 
            if (args[0].value.toLowerCase() == "usd") {
                state.warn.push("usd->usd exchange rate will always be 1")
                return {
                    '*' : {
                        type: "value", 
                        value: 1,
                        ts: ts
                    }
                };
            }

            // date given is a range
            if (args[1].type == "range") {

                // OPTIMIZE: this algo has bad time complexity, convert to be like quote cmds
                //   specificially the use of tlRangeDistr is bad; should use [].filter

                // todo: check for warn conditions
                const hist = await forex.historicData(args[0].value);

                // FIXME: TODO:
                // compare to date.now()/period
                // add difference to ret keys

                //
                let ret = {};
                let keys = Object.keys(hist.price)
                    .filter(k => k > args[1].value[0] && k < args[1].value[1])
                    .sort();

                for (let i = 0; i < keys.length; i++)
                    ret[keys[i]] = {
                        type:"value",
                        value: Number(hist.price[keys[i]]),
                        ts: keys[i],
                    };

                if (!Object.keys(ret).length)
                    return { [ts] : {
                        type: "value",
                        value: NaN,
                        ts: ts,
                    }};

                return ret;

            }
        },
        in : 2, out: 1, static: true,
        args: [
            {
                name: "Symbol",
                type: "string",
                description: "Name of currency to exchange to USD",
            }, {
                name: "Timestamp",
                type: "number,date",
                description: "point in time to make quote",
            }
        ],
        nl: (args, nl_args) => `${nl_args[0].toUpperCase()} to USD exchange rate ${nl_args[1] || args[1]}`,
        template: "{{0}} to USD exchange rate from {{1}}"
    },


    "quote_crypto" : {
        action: async (args, state, ts) => {
            if (args[0].type != "value")
                throw Error("Wrong type passed to _timeline.quote_crypto");

            // likely result of constant expr
            if (args[1].type == "value") {
                const q = await forex.historicQuote(args[0].value, args[1].value);
                return {
                    [ ts ] : {
                        type: "value",
                        value: q,
                        ts: ts,
                    }
                };
            }

            // date given is a range

            // todo: check for warn conditions
            const hist = await forex.historicData(args[0].value);

            const ret = {};
            let keys = Object.keys(hist.price)
                .filter(k => k > args[1].value[0] && k < args[1].value[1])
                .sort();


            // do I need to include a 'start' timestamp?
            // probably not /shrug

            for (let i = 0; i < keys.length; i++)
                ret[keys[i]] = {
                    type:"value",
                    value: {
                        price: Number(hist.price[keys[i]]),
                        marketCap: Number(hist.marketCap[keys[i]]),
                        volume: Number(hist.volume[keys[i]]),
                    },
                    ts: keys[i],
                };

            return ret;

        },
        in : 2, out: 1, static: true,
        args: [
            {
                name: "Symbol",
                type: "string",
                description: "Name of CryptoCurrency to quote",
            }, {
                name: "Timestamp",
                type: "number,date",
                description: "point in time to make quote",
            }
        ],
        nl: (args, nl_args) => `${nl_args[0].toUpperCase()} quote ${nl_args[1] || args[1]}`,
        template: "{{0}} quote from {{1}}"
    },

    "quote_equity" : {
        action: async (args, state, ts) => {
            if (args[0].type != "value")
                throw Error("Wrong type passed to _timeline.quote_coin");

            // likely result of constant expr
            if (args[1].type == "value") {
                const q = await sdata.historicQuote(args[0].value, args[1].value);
                return {
                    [ ts ] : {
                        type: "value",
                        value: q,
                        ts: ts,
                    }
                };
            }

            // date given is a range

            // todo: check for warn conditions
            const hist = await sdata.historicData(args[0].value);

            //
            const ret = {};
            let keys = Object.keys(hist.price)
                .filter(k => k > args[1].value[0] && k < args[1].value[1])
                .sort();


            // do I need to include a 'start' timestamp?
            // probably not /shrug

            //
            for (let i = 0; i < keys.length; i++)
                ret[keys[i]] = {
                    type:"value",
                    value: {
                        price: Number(hist.price[keys[i]]),
                        volume: Number(hist.volume[keys[i]]),
                        high: Number(hist.high[keys[i]]),
                        low: Number(hist.low[keys[i]]),
                        open: Number(hist.open[keys[i]]),
                        close: Number(hist.close[keys[i]]),
                    },
                    ts: keys[i],
                };

            return ret;

        },
        in : 2, out: 1, static: true,
        args: [
            {
                name: "Symbol",
                type: "string",
                description: "Name of equity to quote",
            }, {
                name: "Timestamp",
                type: "number,date",
                description: "point in time to make quote",
            }
        ],
        nl: (args, nl_args) => `${nl_args[0].toUpperCase()} quote ${nl_args[1] || args[1]}`,
        template: "{{0}} quote from {{1}}"
    },

};



module.exports.meta = {

    // TODO: replace these with lookback based version
    "price" : {
        in: 2, out: 1, static: true,
        title : "Price",
        subtitle : "Get the price of an equity symbol",
        params : {
            "When?" : {
                type: "number,date",
                tooltip: "Specific point in time (epoch ms)",
                input: {
                    type: "disabled",
                },
            },
            "Symbol" : {
                type: "string",
                tooltip: "Symbol for the equity of interest",
                input: {
                    type: "text",
                    constraints: ["equity symbol"]
                }
            }

        },
        nl: (args, nl_args) => `Price of ${(nl_args[0] || args[0]).toUpperCase()} ${nl_args[1] || args[1]}`,
        category: "Rates",
        template: "{{Symbol}} Price {{When?}}",
        syntax: "{{When?}} {{Symbol}} price",
        returns: "number",
        tests: [0.00001 , 11231, ],
    },
    "exchange" : {
        in: 2, out: 1, static: true,
        title : "USD Exchange Rate",
        subtitle : "Get the USD Exchange rate of a given currency",
        params : {
            "When?" : {
                type: "number,date",
                tooltip: "Specific point in time",
                input: {
                    type: "disabled",
                },
            },
            "Symbol" : {
                type: "string",
                tooltip: "Symbol for the equity of interest",
                input: {
                    type: "text",
                    constraints: ["currency symbol"]
                },
            }
        },
        nl: (args, nl_args) => `Price of ${(nl_args[0] || args[0]).toUpperCase()} ${nl_args[1] || args[1]}`,
        category: "Rates",
        template: "{{Symbol}}->USD {{When?}}",
        syntax: "{{When?}} {{Symbol}} exchange",
        returns: "number",
        tests: [0.00001 , 11231, ],
    },
    
};