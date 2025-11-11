// const debug = require("debug")("quote:memory");

const memoryCache = {
    /*
    [assetClass + symbol]: {
            ts: 122321312,
            price: 123.45,
            volume: 1000, ... },
            ...
        ]
        ...
    }
    */
};

const getLiveQuoteMemory = (assetClass, symbol) => {
    const time = Date.now();
    const key = `${assetClass}${symbol.toLowerCase()}`;
    const cache = memoryCache[key];

    if (cache && cache.ts > time - 1000 * 60 * 2) return cache;
    return
}

const saveLiveQuoteMemory = (assetClass, symbol, data) => {
    const key = `${assetClass}${symbol.toLowerCase()}`;
    memoryCache[key] = data;
}

module.exports = { getLiveQuoteMemory, saveLiveQuoteMemory };
