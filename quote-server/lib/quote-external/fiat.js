const globals = require("../globals");
const AlphaVantage = require("../api/alphavantage.js");
const av = new AlphaVantage(globals.alphavantage_key);
const { getHistoricQuoteMemory, getHistoryMemory, mergeMemory } = require("../quote-memory/memory-historic");
const { mergeSql } = require("../quote-sql/cache");
const debug = require("debug")("quote:external:fiat");

/**
 * Executes an API call to AlphaVantage to fetch current symbol data.
 * Handles errors. Formats the data.
 *
 * @param {Array<string>} symbols List of symbols to query
 *
 * @return {Array<{ ts: number, price: number }>} Quotes
 *      ts:     timestamp of the quote, from the provider
 *      price:  exchange rate of the currency
 */
const getQuotesExternalFiat = async (symbols) => {
    // get quotes for symbols
    const quotes = await Promise.all(
        symbols.map(async from_currency => {
            const ret = av.polish(await av.get({
                function: "CURRENCY_EXCHANGE_RATE",
                from_currency,
                to_currency: "USD",
            }))
            /* istanbul ignore next */
            if (!ret || !ret.rate || !ret.rate.to_currency) {
                debug("Error obtaining forex info from AlphaVantage for %s", from_currency);
                return
            }
            return ret
        })
    );

    return quotes
        .filter(d => Boolean(d) && Boolean(d.rate))
        .map(d => ({
            symbol: d.rate.from_currency,
            price: Number(d.rate.value),
            ts: Date.parse(d.rate.updated)
        }))
};

const getQuoteHistoricExternalFiat = async (symbol, start, end) => {
    // first we fetch the whole history, because the API only allows for that
    const data = start > Date.now() - 1000 * 60 * 60 * 24 * 5
        ? await doIntradayApiCall(symbol, start <= Date.now() - 1000 * 60 * 60)
        : await doDailyApiCall(symbol, start <= Date.now() - 1000 * 60 * 60 * 24 * 100);
    /* istanbul ignore next */
    if (!data) return;

    // now we have to update the 2 caches we have, memory and sql

    // merge with memory cache
    mergeMemory("fiat", symbol, data);

    // merge with sql cache
    mergeSql("fiat", symbol, data);

    // now we use the logic built into the memory cache to fetch the data point
    if (end) {
        return getHistoryMemory("fiat", symbol, start, end);
    } else {
        return getHistoricQuoteMemory("fiat", symbol, start);
    }
}

const doDailyApiCall = async (from_symbol, long) => {
    debug("symbol to get: %s", from_symbol);
    // get quotes for symbols
    const response = av.polish(await av.get({
        function: "FX_DAILY",
        from_symbol,
        to_symbol: "USD",
        outputsize: long ? "full" : "compact"
    }));
    const hist = response.data;

    /*
    hist = {
        '2019-04-08T00:00:00.000Z':
            { open: '0.0090', high: '0.0090', low: '0.0090', close: '0.0090' },
        '2019-04-07T00:00:00.000Z':
            { open: '0.0089', high: '0.0090', low: '0.0089', close: '0.0090' },
    }
    */

    /* istanbul ignore next */
    if (!hist) {
        debug("Error obtaining forex info from AlphaVantage for %s", from_symbol);
        return
    }
    return Object.keys(hist).map(k => {
        const data = hist[k]
        return {
            high: Number(data.high),
            low: Number(data.low),
            price: Number(data.close),
            ts: Date.parse(k)
        }
    });
};

const doIntradayApiCall = async (from_symbol, long) => {
    debug("symbol to get: %s", from_symbol);
    // get quotes for symbols
    const hist = av.polish(await av.get({
        function: "FX_INTRADAY",
        from_symbol,
        to_symbol: "USD",
        interval: "1min",
        outputsize: long ? "full" : "compact"
    }))["Time Series FX (1min)"];

    /*
    "Time Series FX (1min)": {
        '2019-07-19T15:00:00.000Z':
        {
            open: '107.7280',
            high: '107.7400',
            low: '107.6700',
            close: '107.7320'
        },
        '2019-07-19T14:00:00.000Z':
        {
            open: '107.7770',
            high: '107.7950',
            low: '107.6700',
            close: '107.7310'
        },
    */

    /* istanbul ignore next */
    if (!hist) {
        debug("Error obtaining forex info from AlphaVantage for %s", from_symbol);
        return
    }
    return Object.keys(hist).map(k => {
        const data = hist[k]
        return {
            price: Number(data.close),
            high: Number(data.high),
            low: Number(data.low),
            ts: Date.parse(k)
        }
    });
};


module.exports = { getQuotesExternalFiat, getQuoteHistoricExternalFiat };
