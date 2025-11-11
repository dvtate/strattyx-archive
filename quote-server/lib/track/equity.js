const db = require("../db");
// const debug = require("debug")("quote:track");
const { getSymbols, recordEvent } = require("./track");
const { getQuotesExternalEquity } = require("../quote-external/equity");

/**
 * Gets live quote for equity symbol.
 *
 * @param {string=} symbol Symbol to get live quote for. If ommitted, gets
 *      from the database all symbols that are marked for monitoring.
 */
const trackEquity = async (symbol) => {
    // get list of symbols to track
    const symbols = symbol ? [symbol] : await getSymbols("equity");
    /* istanbul ignore next */
    if (!symbols) return;
    recordEvent("track", "equity", "total", symbols.length);

    const rows = await getQuotesExternalEquity(symbols);
    recordEvent("track", "equity", "fail", symbols.length - rows.length);
    /* istanbul ignore next */
    if (!rows || !rows.length) return;

    // transforms into sql value string
    const data = rows
        .map(row => "('equity'," +
            [
                row.symbol,
                row.ts.toString(),
                row.price,
                row.volume,
                row.high,
                row.low,
            ].map(db.escape).join(",") + ')')
        .join(",")

    const statsProm = db.query(`REPLACE INTO quote (assetClass, symbol, ts,
        price, volume, high24h, low24h)
        VALUES ${data}`);
    if (symbol) { // no need to wait that query and check errors if we are serving a request
        return rows[0]
    }

    const stats = await statsProm;
    /* istanbul ignore next */
    if (stats instanceof Error) return;

    return stats.affectedRows;
}

module.exports = { trackEquity }
