const globals = require("../globals");
const db = require("../db");
const stockData = require("../data/stock_data");
const forex = require("../data/forex");
const quote = require("../quote_api");


module.exports.cmds = {
    "stoploss" : async state => {
        const strategyId = state.stack.pop();

        if (!sid || !symbol)
            return state.stack.push(false);

        let symbol, symbolType;
        try {
            [ { symbol, symbolType } ] = await db.queryProm("SELECT symbol, symbolType FROM strategies \
                WHERE strategyId=?;", [ strategyId ], true);
        } catch (e) {
            console.error(e);
            return state.stack.push(false);
        }

        let livePrice = await quote.live(symbolType, symbol);
        let purchasePrice; 
        try {
            [ { pricePerShare : purchasePrice} ] = await db.queryProm("SELECT pricePerShare FROM transactions \
                WHERE strategyId=? ORDER BY timeOfDay DESC LIMIT 1;", [ strategyId ], true);
        } catch (e) {
            console.log(e);
            return state.stack.push(false);
        }
        livePrice = await livePrice;
        livePrice = livePrice.price || livePrice.close || livePrice.open;
        const stoploss = livePrice < (purchasePrice || undefined);
        state.stack.push(stoploss);


        if (stoploss)
            state.resolutions.push({
                command: ["stoploss"],
                resources: [
                    {
                        title: "Stoploss Triggered",
                        relevance: `Stoploss Triggered:
    - Live price per share is: $${livePrice}
    - Purchase price was: $${purchasePrice}`,
                    },
                ],
            });

    },
    "_stoploss" : state => {
        state.stack.push(false);
    },
};

module.exports.timeline = {
    "stoploss" : {
        action: async (args, state, ts) => {
            return {
                [ ts ] : {
                    type: "value",
                    value: false,
                    ts: ts
                }
            };
        },
        in: 1, out: 1, dynamic: true,
        nl: () => "price drops below purchase price",
    },
    "_stoploss" : {
        action: async (args, state, ts) => {
            return {
                [ ts ] : {
                    type: "value",
                    value: false,
                    ts: ts
                }
            };
        },
        in: 0, out: 1, dynamic: true,
        nl: () => "price drops below purchase price",
    }
};

/* this is only for legacy strategies
module.exports.meta = {
    "_stoploss" : {
        in: 0, out: 1, static: false, dynamic: true,
        title: "Automatic Stoploss",
        subtitle: "Becomes true when live price drops below the purchase price",
        params: {},
        nl: () => `price dropped below purchase price`
    }
};
*/