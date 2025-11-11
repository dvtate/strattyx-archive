const db = require("../db");
// const debug = require("debug")("quote:track");
const { getSymbols, recordEvent } = require("./track");
const { getQuotesExternalFiat } = require("../quote-external/fiat");

const trackFiat = async (symbol) => {
    // get list of symbols to track
    const symbols = symbol ? [symbol] : await getSymbols("fiat");
    /* istanbul ignore next */
    if (!symbols) return;
    recordEvent("track", "fiat", "total", symbols.length);

    const rows = await getQuotesExternalFiat(symbols);
    recordEvent("track", "fiat", "fail", symbols.length - rows.length);
    /* istanbul ignore next */
    if (!rows || !rows.length) return;

    // transforms into sql value string
    const data = rows
        .map(row => "('fiat'," +
            [
                row.symbol,
                row.ts.toString(),
                row.price,
            ].map(db.escape).join(",") + ')')
        .join(",")

    const statsProm = db.query(`REPLACE INTO quote (assetClass, symbol, ts, price)
        VALUES ${data}`);
    if (symbol) { // no need to wait that query and check errors if we are serving a request
        return rows[0]
    }

    const stats = await statsProm;
    /* istanbul ignore next */
    if (stats instanceof Error) return;

    return stats.affectedRows;
}

module.exports = { trackFiat }
