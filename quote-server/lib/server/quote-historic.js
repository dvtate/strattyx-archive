const db = require("../db");
const debug = require("debug")("quote:historic");
const { getHistoricQuoteMemory } = require("../quote-memory/memory-historic");
const { getQuoteSql } = require("../quote-sql/sql-historic");
const { recordEvent } = require("../track/track");
const { getQuoteHistoricExternalEquity } = require("../quote-external/equity");
const { getQuoteHistoricExternalCrypto } = require("../quote-external/crypto");
const { getQuoteHistoricExternalFiat } = require("../quote-external/fiat");
const getQuoteExternal = {
    equity: getQuoteHistoricExternalEquity,
    crypto: getQuoteHistoricExternalCrypto,
    fiat: getQuoteHistoricExternalFiat,
}

module.exports = async (req, res) => {
    const { assetClass, symbol, time } = req.params;

    /* istanbul ignore next */
    if (assetClass !== "equity" && assetClass !== "crypto" && assetClass !== "fiat") {
        return res.status(400).send(`Unknown asset class "${assetClass}", possible options are: equity, crypto or fiat.`)
    }
    /* istanbul ignore next */
    if (!symbol) return res.status(400).send("Symbol is required");

    const timeNumber = Number(time)
    /* istanbul ignore next */
    if (!timeNumber) {
        return res.status(400).send("Invalid time value")
    }

    recordEvent("api", assetClass);

    // let's go ahead and mark this symbol as being used, async
    db.query("REPLACE INTO quoteTracking (assetClass, symbol, lastUsed) VALUES (?, ?, NOW())",
        [assetClass, symbol.toLowerCase()]);

    // we have 2 levels of cache; in other words, 3 sources of info
    // let's try memory first
    const fromMemory = getHistoricQuoteMemory(assetClass, symbol, timeNumber);
    if (fromMemory && Math.abs(timeNumber - fromMemory.ts) < 1000 * 60 * 60 * 24) {
        return res.send(fromMemory)
    }

    // memory failed us, so let's try sql next
    const fromSql = await getQuoteSql(assetClass, symbol, timeNumber);
    if (fromSql && Math.abs(timeNumber - fromSql.ts) < 1000 * 60 * 60 * 24) {
        return res.send(fromSql)
    }

    // apparently we have never seen this quote before, so we have to ask externally
    const fromExternal = await getQuoteExternal[assetClass](symbol, timeNumber);
    /* istanbul ignore next */
    if (!fromExternal) {
        recordEvent("api", assetClass, "fail");
        debug("No source was able to provide %s/%s/%d", assetClass, symbol, timeNumber);
        return res.status(500).send("Not available")
    }

    res.send(fromExternal)
}
