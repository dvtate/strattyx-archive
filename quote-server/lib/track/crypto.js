const db = require("../db");
// const debug = require("debug")("quote:track");
const { getSymbols, recordEvent } = require("./track");
const { getQuotesExternalCrypto } = require("../quote-external/crypto");

const trackCrypto = async (symbol) => {
    // get list of symbols to track
    const symbols = symbol ? [symbol] : await getSymbols("crypto");
    /* istanbul ignore next */
    if (!symbols) return;
    recordEvent("track", "crypto", "total", symbols.length);

    const rows = await getQuotesExternalCrypto(symbols);
    recordEvent("track", "crypto", "fail", symbols.length - rows.length);
    /* istanbul ignore next */
    if (!rows || !rows.length) return;

    // transforms into sql value string
    const data = rows
        .map(row => "('crypto'," +
            [
                row.symbol,
                row.ts.toString(),
                row.price,
                row.marketCap,
                row.volume,
                row.high24h,
                row.low24h,
                row.circulatingSupply,
                row.totalSupply,
            ].map(db.escape).join(",") + ')')
        .join(",")

    const statsProm = db.query(`REPLACE INTO quote (assetClass, symbol, ts,
        price, marketCap, volume, high24h, low24h, circulatingSupply, totalSupply)
        VALUES ${data}`);
    if (symbol) { // no need to wait that query and check errors if we are serving a request
        return rows ? rows[0] : rows
    }

    const stats = await statsProm;
    /* istanbul ignore next */
    if (stats instanceof Error) return;

    return stats.affectedRows;
}


module.exports = { trackCrypto };
