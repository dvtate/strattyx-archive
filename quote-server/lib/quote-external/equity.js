const globals = require("../globals");
const AlphaVantage = require("../api/alphavantage.js");
const av = new AlphaVantage(globals.alphavantage_key);
const { getHistoricQuoteMemory, getHistoryMemory, mergeMemory } = require("../quote-memory/memory-historic");
const { mergeSql } = require("../quote-sql/cache");
const debug = require("debug")("quote:external:equity");

/**
 * Executes an API call to AlphaVantage to fetch current symbol data.
 * Handles errors. Formats the data.
 *
 * @param {Array<string>} symbols List of symbols to query
 *
 * @return {Array<{ ts: number, open: number, high: number, low:number,
 *      price: number, volume: number, close: number}>} Quotes
 *      ts:     timestamp of the data, added locally
 *      open:   open price
 *      high:   highest price
 *      low:    lowest price
 *      price:  current price
 *      volume: trading volume
 *      close:  closing price
 */
const getQuotesExternalEquity = async (symbols) => {
    // get quotes for symbols
    const quotes = await Promise.all(
        symbols.map(async symbol => {
            try {
                const ret = av.polish(await av.get({
                    function: "GLOBAL_QUOTE",
                    symbol,
                }));
                /* istanbul ignore next */
                if (!ret || !ret.data || !ret.data.symbol) {
                    debug("Error obtaining info from AlphaVantage for %s: %O", symbol, ret);
                    return
                }
                return ret
            } catch (e) {
                debug(e);
                return
            }
        })
    );

    // data = {
    //     symbol: 'GOOG',
    //     open: '1146.0000',
    //     high: '1158.5000',
    //     low: '1145.0000',
    //     price: '1153.5800',
    //     volume: '1222664',
    //     latest_trading_day: '2019-07-16',
    //     prev_close: '1150.3400',
    //     change: '3.2400',
    //     change_percent: '0.2817%'
    // }

    const ts = Date.now();
    return quotes
        .filter(d => Boolean(d) && Boolean(d.data))
        .map(d => ({
            symbol: d.data.symbol,
            ts,
            price: Number(d.data.price),
            high: Number(d.data.high),
            low: Number(d.data.low),
            volume: Number(d.data.volume),
        }))
};

const getQuoteHistoricExternalEquity = async (symbol, start, end) => {
    // first we fetch the whole history, because the API only allows for that


    const externalData = [
        await doTimeSeriesIntradayApiCall(symbol, start <= Date.now() - 1000 * 60 * 80),
        await doTimeSeriesDailyApiCall(symbol, start <= Date.now() - 1000 * 60 * 60 * 24 * 100)
    ];
    
    const [ data, bonusData ] = start > Date.now() - 1000 * 60 * 60 * 24 * 5
        ? externalData : externalData.reverse();

    /* istanbul ignore next */
    if (!data) return;

    // now we have to update the 2 caches we have, memory and sql

    // merge with memory cache
    mergeMemory("equity", symbol, data);
    mergeMemory("equity", symbol, bonusData);

    // merge with sql cache
    mergeSql("equity", symbol, data);
    mergeSql("equity", symbol, bonusData);

    // now we use the logic built into the memory cache to fetch the data point
    if (end) {
        return getHistoryMemory("equity", symbol, start, end);
    } else {
        return getHistoricQuoteMemory("equity", symbol, start);
    }
}

const doTimeSeriesDailyApiCall = async (symbol, long) => {
    try {
        const response = av.polish(await av.get({
            function: "TIME_SERIES_DAILY",
            symbol,
            outputsize: long ? "full" : "compact",
        }));
        const series = response.data;

        /*
        series = {
            '2019-07-18T09:50:45.000Z':
            {
                open: '214.0150',
                high: '214.0150',
                low: '214.0150',
                close: '214.0150',
                volume: '0'
            },
            '2019-07-18T09:30:00.000Z':
            {
                open: '214.3530',
                high: '214.3530',
                low: '213.9100',
                close: '214.0400',
                volume: '84074'
            }
        };
        */

        return Object.keys(series).map(k => {
            const data = series[k];
            return {
                price: Number(data.close),
                high: Number(data.high),
                low: Number(data.low),
                volume: Number(data.volume),
                ts: Date.parse(k)
            }
        })
    } catch (e) { /* istanbul ignore next */
        debug("AV API error: %o", e);
    }
}

const doTimeSeriesIntradayApiCall = async (symbol, long) => {
    try {
        const response = av.polish(await av.get({
            function: "TIME_SERIES_INTRADAY",
            symbol,
            interval: "1min",
            outputsize: long ? "full" : "compact",
        }));
        const hist = response.data;

        /*
        data = {
            '2019-07-18T09:50:45.000Z':
            {
                open: '214.0150',
                high: '214.0150',
                low: '214.0150',
                close: '214.0150',
                volume: '0'
            },
            '2019-07-18T09:30:00.000Z':
            {
                open: '214.3530',
                high: '214.3530',
                low: '213.9100',
                close: '214.0400',
                volume: '84074'
            }
        };
        */

        return Object.keys(hist).map(k => {
            const data = hist[k];
            return {
                price: Number(data.close),
                high: Number(data.high),
                low: Number(data.low),
                volume: Number(data.volume),
                ts: Date.parse(k)
            }
        })
    } catch (e) { /* istanbul ignore next */
        debug("AV API error: %o", e);
    }
}


module.exports = { getQuotesExternalEquity, getQuoteHistoricExternalEquity };
