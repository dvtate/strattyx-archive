const db = require("../db");
const debug = require("debug")("quote:history");
const { getHistoryMemory } = require("../quote-memory/memory-historic");
const { getHistorySql } = require("../quote-sql/sql-history");
const { recordEvent } = require("../track/track");
const { getQuoteHistoricExternalEquity } = require("../quote-external/equity");
const { getHistoryExternalCrypto } = require("../quote-external/crypto");
const { getQuoteHistoricExternalFiat } = require("../quote-external/fiat");
const getHistoryExternal = {
    equity: getQuoteHistoricExternalEquity,
    crypto: getHistoryExternalCrypto,
    fiat: getQuoteHistoricExternalFiat,
}

const minutesPerQuote = {
    equity: 1,
    fiat: 1,
    crypto: 5,
}

module.exports = async (req, res) => {
    const { start, end } = req.query;
    const { assetClass, symbol } = req.params;
    const startTs = Number(start);
    const endTs = Number(end);

    /* istanbul ignore next */
    if (isNaN(startTs) || startTs < 0) {
        return res.status(400).send("Missing 'start' parameter")
    }
    /* istanbul ignore next */
    if (isNaN(endTs) || endTs <= 0) {
        return res.status(400).send("Missing 'end' parameter")
    }
    /* istanbul ignore next */
    if (startTs > endTs) {
        return res.status(400).send("Parameter 'start' must be a timestamp before 'end'")
    }
    /* istanbul ignore next */
    if (assetClass !== "equity" && assetClass !== "crypto" && assetClass !== "fiat") {
        return res.status(400).send(`Unknown asset class "${assetClass}", possible options are: equity, crypto or fiat.`)
    }
    /* istanbul ignore next */
    if (!symbol) return res.status(400).send("Symbol is required");

    recordEvent("api", assetClass);

    // let's go ahead and mark this symbol as being used, async
    db.query("REPLACE INTO quoteTracking (assetClass, symbol, lastUsed) VALUES (?, ?, NOW())",
        [assetClass, symbol.toLowerCase()]);

    const intraDay = startTs >= Date.now() - 1000 * 60 * 60 * 24;
    const minResults = intraDay
        ? (endTs - startTs) / (1000 * 60 * minutesPerQuote[assetClass]) - 1 // if intra-day, about one quote every 5 min
        : (endTs - startTs) / (1000 * 60 * 60 * 24) / 2 // if not, about one quote every other day

    const fromMemory = getHistoryMemory(assetClass, symbol, startTs, endTs);
    if (fromMemory && fromMemory.length >= minResults)
        return res.send(fromMemory);

    const fromSql = await getHistorySql(assetClass, symbol, startTs, endTs);
    if (fromSql && fromSql.length >= minResults)
        return res.send(fromSql);

    // apparently we have never seen this quote before, so we have to ask externally
    const fromExternal = await getHistoryExternal[assetClass](symbol, startTs, endTs);
    /* istanbul ignore next */
    if (!fromExternal) {
        recordEvent("api", assetClass, "fail");
        debug("No source was able to provide %s/%s from %d to %d", assetClass, symbol, startTs, endTs);
        return res.status(500).send("Not available")
    }
    res.send(fromExternal)
}
