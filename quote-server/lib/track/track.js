const db = require("../db");
const chalk = require("chalk");
// const debug = require("debug")("quote:track");

const stats = {
    api: {
        equity: { total: 0, miss: 0, fail: 0 },
        crypto: { total: 0, miss: 0, fail: 0 },
        fiat: { total: 0, miss: 0, fail: 0 },
    },
    track: {
        equity: { total: 0, fail: 0 },
        crypto: { total: 0, fail: 0 },
        fiat: { total: 0, fail: 0 },
    }
}

/**
 * Gets from the database all symbols that need to be live monitored.
 *
 * @param {string} assetClass "equity" | "crypto" | "fiat".
 *
 * @return {string[]} List of symbols.
 */
const getSymbols = async (assetClass) => {
    const watchList = await db.query(`SELECT symbol FROM quoteTracking
    WHERE assetClass=? AND lastUsed >= NOW() - interval 2 day`,
        [assetClass]);

    /* istanbul ignore next */
    if (watchList instanceof Error) return;
    /* istanbul ignore next */
    if (!watchList.length) return;

    return watchList.map(row => row.symbol);
};

const printStats = () => {
    const equityPercentHits = stats.api.equity.total ? (1 - stats.api.equity.miss / stats.api.equity.total) * 100 : 0;
    const cryptoPercentHits = stats.api.crypto.total ? (1 - stats.api.crypto.miss / stats.api.crypto.total) * 100 : 0;
    const fiatPercentHits = stats.api.fiat.total ? (1 - stats.api.fiat.miss / stats.api.fiat.total) * 100 : 0;
    const apiEquityFailed = stats.api.equity.fail ? ` ${stats.api.equity.fail} ` : '';
    const apiCryptoFailed = stats.api.crypto.fail ? ` ${stats.api.crypto.fail} ` : '';
    const apiFiatFailed = stats.api.fiat.fail ? ` ${stats.api.fiat.fail} ` : '';
    const trackEquityFailed = stats.track.equity.fail ? ` ${stats.track.equity.fail} ` : '';
    const trackCryptoFailed = stats.track.crypto.fail ? ` ${stats.track.crypto.fail} ` : '';
    const trackFiatFailed = stats.track.fiat.fail ? ` ${stats.track.fiat.fail} ` : '';
    console.log(chalk`{bold ${new Date().toISOString()}}`
        + chalk` API equity {bgBlue.white  ${stats.api.equity.total} } {bgGreen.white  ${equityPercentHits.toFixed(1)}% } {bgRed.white ${apiEquityFailed || ''}}`
        + chalk` crypto {bgBlue.white  ${stats.api.crypto.total} } {bgGreen.white  ${cryptoPercentHits.toFixed(1)}% } {bgRed.white ${apiCryptoFailed || ''}}`
        + chalk` fiat {bgBlue.white  ${stats.api.fiat.total} } {bgGreen.white  ${fiatPercentHits.toFixed(1)}% } {bgRed.white ${apiFiatFailed || ''}}`
        + chalk`   TRACK equity {bgBlue.white  ${stats.track.equity.total} } {bgRed.white ${trackEquityFailed}}`
        + chalk` crypto {bgBlue.white  ${stats.track.crypto.total} } {bgRed.white ${trackCryptoFailed}}`
        + chalk` fiat {bgBlue.white  ${stats.track.fiat.total} } {bgRed.white ${trackFiatFailed}}`
    );
}

const recordEvent = (source, assetClass, event = "total", count = 1) => {
    if (source !== "api" && source !== "track") throw `Invalid source '${source}'`;
    if (assetClass !== "equity" && assetClass !== "crypto" && assetClass !== "fiat") throw `Invalid assetClass '${assetClass}'`;
    if (event !== "total" && event !== "miss" && event !== "fail") throw `Invalid event '${event}'`;
    stats[source][assetClass][event] += count;
    // debug("asset(%s) event(%s) count(+%d) = %d", assetClass, event, count, stats[source][assetClass][event]);
}

module.exports = { getSymbols, printStats, recordEvent };
