const fs = require("fs");

// get relevant modules
const dataFeeds = fs.readdirSync("./data").map(f => {
    if (f.match(/\.js$/) && f != "cache.js" && f != "news")
        return require("./" + f);
    else
        return null;
}).filter(m => !!m);

const preCacheFxns = dataFeeds.map(m => m.preCache).filter(m => !!m);
const resetCacheFxns = dataFeeds.map(m => m.resetCache || m.clearCache || m.manageCache).filter(m => !!m);

// call all preCache fxns
async function preCache() {
    const reqs = preCacheFxns.map(f => f ? f() : undefined);
    await Promise.all(reqs);
}
module.exports.preCache = preCache;

// reset all caches (probably best to use a daily chron if memory becomes an issue)
async function clearCache() {
    const reqs = resetCacheFxns.map(f => f ? f() : undefined);
    await Promise.all(reqs);
}
module.exports.clearCache = clearCache;
