const db = require("../db");

const assetClassQuery = {
    equity: `SELECT ts, price, volume, high24h high, low24h low`,
    crypto: `SELECT ts, price, volume, high24h, low24h, circulatingSupply, totalSupply, marketCap`,
    fiat: `SELECT ts, price`,
}

const getQuoteSql = async (assetClass, symbol, time) => {
    // get the top record in an ordered set, which is ordered by distance to `time`
    const query = assetClassQuery[assetClass] +
        ` FROM quote WHERE assetClass=? AND symbol=? ORDER BY ABS(ts-?) ASC LIMIT 1`;

    const getQuote = await db.query(query,
        [assetClass, symbol, time], true);
    /* istanbul ignore next */
    if ((getQuote instanceof Error) || !getQuote.length) {
        return
    }
    return JSON.parse(JSON.stringify(getQuote[0]))
}

module.exports = { getQuoteSql };
