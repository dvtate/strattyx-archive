
const quoteApi = require("../quote_api.js");
const globals = require("../globals");
const AlphaVantage = require("./alphavantage");
const av = new AlphaVantage(globals.alphavantage_key);

// TODO: use quote server




const qHistoricData = {};


async function preCache() {
    // prevent things from expiring
    for (const sym in qHistoricData)
        qHistoricData[sym].ts -= globals.cache_period;

    const proms = Object.keys(qHistoricData).map(historicData);

    await Promise.all(proms);

    // shift back to way started
    for (const sym in qHistoricData)
        qHistoricData[sym].ts += globals.cache_period;
}

function manageCache() {
    // only keep data < 1h old
    for (const sym in qHistoricData)
        if (Date.now() - qHistoricData[sym].ts > 60 * 60 * 1000)
            delete qHistoricData[sym];
}

// delete old entries
// every 6hrs
setInterval(manageCache, 6 * 60 * 60 * 1000);


//
async function historicData(symbol) {
    try {

        // try to read from cache
        if (qHistoricData[symbol] && Date.now() - qHistoricData[symbol].ts < 1000 * 60 * 60)
            return qHistoricData[symbol];
        
        const resp = await quoteApi.history("equity", symbol, Date.now() - 1000 * 60 * 60 * 24 * 32)
        

        let price = {}, volume = {}, high = {}, low = {};
        for (const point of resp) {
            const ts = point.ts;
            price[ts]  = point.price;
            volume[ts] = point.volume;
            high[ts]   = point.high;
            low[ts]    = point.low;
        }
        
        qHistoricData[symbol] = {
            ts: Date.now(),
            price, volume, high, low
        }
        return qHistoricData[symbol];

        /*
        const hist = av.polish(await av.get({
            function: "TIME_SERIES_INTRADAY",
            symbol: symbol,
            interval: "5min",
            outputsize: "full",
        }))["Time Series (5min)"];

        let open_tl = {}, close_tl = {}, volume_tl = {}, high_tl = {}, low_tl = {};
        for (const ts in hist) {
            const ms = Date.parse(ts);
            close_tl[ms] = hist[ts].close;
            volume_tl[ms] = hist[ts].volume;
            open_tl[ms] = hist[ts].open;
            high_tl[ms] = hist[ts].high;
            low_tl[ms] = hist[ts].low;
        }

        avHistoricData[symbol] = {
            ts: Date.now(),
            price: close_tl,
            volume: volume_tl,
            open: open_tl,
            close: close_tl,
            low: low_tl,
            high: high_tl,
        };
        return avHistoricData[symbol];
        */

    } catch (e) {
        console.error("stock_data::historicData", e);
        return {};
    }
}

async function quote(symbol) {

    try {
        const ret = await quoteApi.live("equity", symbol);
        return ret;
    } catch (e) {
        console.error(e);
        throw e;
    }
}

// get price on past date
async function historicQuote(symbol, ts) {
    const age = Date.now() - ts;
    // less than 1min ago (or future) get live quote
    if (age < 65 * 1000)
        return quote(symbol);

    return await quoteApi.historic("equity", symbol, ts);

}


module.exports = {
    historicData: historicData, // price timeline
    quote: quote, // current price
    historicQuote: historicQuote, // past price
    preCache: preCache, //

};
