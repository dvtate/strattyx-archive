const db = require("../db");

const maxDeltaForValidHit = 1000 * 60 * 60 * 24;
const assetClassQuery = {
    equity: "SELECT ts, price, volume, high24h high, low24h low",
    crypto: "SELECT ts, price, volume, high24h, low24h, marketCap",
    fiat: "SELECT ts, price, high24h high, low24h low",
}

const getHistorySql = async (assetClass, symbol, start, end) => {
    // get the top record in an ordered set, which is ordered by distance to `time`
    const query = assetClassQuery[assetClass] +
        ` FROM quote WHERE assetClass=? AND symbol=? AND ts BETWEEN ? AND ? ORDER BY ts ASC`;

    const getList = await db.query(query,
        [assetClass, symbol, start, end], true);
    /* istanbul ignore next */
    if ((getList instanceof Error) || !getList.length)
        return
    if (getList[0].ts > start + maxDeltaForValidHit || getList[getList.length - 1].ts < end - maxDeltaForValidHit)
        return

    return JSON.parse(JSON.stringify(getList));
}

module.exports = { getHistorySql };
