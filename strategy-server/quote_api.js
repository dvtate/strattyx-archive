
// uses quote server for things like prices and stuff

const request = require("request-promise-native");
const globals = require("./globals");

let cache = {
    live : {
        equity: {
            // value: { ... }
            // ts: Date.now()
        },
        crypto: {},
        fiat: {}
    },
    historic: {
        equity: {},
        crypto: {},
        fiat: {}
    }, 
    history: {
        equity: {},
        crypto: {},
        fiat: {}
    },
};


// live quote
async function live(symbolType, symbol) {
    if (cache.live[symbolType][symbol] && Date.now() - cache.live[symbolType][symbol].ts > 1000 * 30)
        return cache.live[symbolType][symbol].value;
    
    const ret = JSON.parse(await request(
        `${globals.quote_base_url}/quote/${symbolType}/${symbol}`));
    
    cache.live[symbolType][symbol] = { ts: Date.now(), value: ret};
    
    return ret;
}

// quote at a specific instance in time
async function historic(symbolType, symbol, ts) {
    return JSON.parse(await request(
        `${globals.quote_base_url}/quote/${symbolType}/${symbol}/${ts}`));
}

// history over period of time
async function history(symbolType, symbol, start, end) {
    return JSON.parse(await request(
        `${globals.quote_base_url}/history/${symbolType}/${symbol}?start=${start}&end=${end || Date.now()}`));
}

module.exports = { live, historic, history };
