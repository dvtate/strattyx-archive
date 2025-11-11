const globals = require("../globals");
const AlphaVantage = require("./alphavantage");
const av = new AlphaVantage(globals.alphavantage_key);

let cache = {};

async function preCache() {
    const proms = Object.keys(cache).map(fetch);
    await Promise.all(proms);
}

function clearCache() {
    cache = {};
}


// use av api and add to cache
async function fetch(obj) {
    let str;
    if (typeof obj == "string") {
        str = obj;
        obj = JSON.parse(obj);
    } else {
        str = JSON.stringify(obj);
    }

    const ret = av.polish(await av.get(obj));
    cache[str] = { ts: Date.now(), value: ret };

    return ret;
}


// try to use cache, fallback to fetch if needed
async function get(obj) {
    const q = JSON.stringify(obj);
    if (cache[q] && Date.now() - cache[q].ts < globals.cache_period)
        return cache[q].value;

    return await fetch(obj);
}



module.exports = {
    preCache, clearCache, get, fetch,
};
