const debug = require("debug")("quote:memory");

const maxDeltaForValidHit = 1000 * 60 * 60 * 24;

const memoryCache = {
    /*
    [assetClass + symbol]: {
        ts: epoch ms,
        data: [
            { ts: 122321312, open: 123.45, close: 736.28, volume: 1000, ... },
            { ts: 212342143, open: 987.65, close: 936.28, volume: 2000, ... },
            ...
        ]
        ...
    }
    */
};

const getHistoricQuoteMemory = (assetClass, symbol, ts) => {

    // try to read from cache
    const cache = memoryCache[`${assetClass}${symbol.toLowerCase()}`];

    // if no hit, or if most recent data point is already 24 hours before the time we are looking for,
    // ignore cache
    if (!cache || cache.ts < ts - maxDeltaForValidHit)
        return;


    const data = cache.data;
    /* istanbul ignore next */
    if (!data || !data.length)
        return;


    // TODO: optimization: binary search possible, if we keep the array sorted
    const found = data.reduce((closest, price) => {
        if (!closest || Math.abs(price.ts - ts) < Math.abs(closest.ts - ts)) {
            return price
        } else {
            return closest
        }
    });

    return found
};

const getHistoryMemory = (assetClass, symbol, start, end) => {
    const cache = memoryCache[`${assetClass}${symbol.toLowerCase()}`];
    if (!cache || cache.ts < start - maxDeltaForValidHit)
        return;

    const data = cache.data;
    /* istanbul ignore next */
    if (!data || !data.length)
        return;

    const list = data.filter(point => point.ts >= start && point.ts <= end)
    if (!list.length
        || list[0].ts < start - maxDeltaForValidHit
        || list[list.length - 1].ts > end + maxDeltaForValidHit)
        return;

    return list
}

const mergeMemory = (assetClass, symbol, data) => {
    const cache = memoryCache[`${assetClass}${symbol.toLowerCase()}`];
    debug("Merging %s/%s cache (now=%d items, adding=%d items)", assetClass, symbol, (cache && cache.data.length) || 0, data.length);

    // the easy scenario is when there was no previous cache; merging is just setting
    if (!cache) {
        memoryCache[`${assetClass}${symbol.toLowerCase()}`] = {
            ts: data.reduce((p, c) => c.ts > p ? c.ts : p, -1),
            data: data.sort((a, b) => Math.sign(a.ts - b.ts))
        };
        return
    }

    // we have two objects that might overlap
    // let's find what's new and only append those
    const cacheData = cache.data
    data.forEach(point => {
        const ts = point.ts
        if (cacheData.findIndex(cacheItem => cacheItem.ts === ts) === -1) {
            cacheData.push(point)
        }
    })
    cache.data = cacheData.sort((a, b) => Math.sign(a.ts - b.ts))
    cache.ts = cache.data[cache.data.length - 1].ts;
}

// method for testing purposes only
const clearCache = (assetClass, symbol) =>
    delete memoryCache[`${assetClass}${symbol.toLowerCase()}`];

module.exports = { getHistoricQuoteMemory, mergeMemory, getHistoryMemory, clearCache };
