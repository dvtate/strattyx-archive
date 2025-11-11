const globals = require("../globals");

const quoteApi = require("../quote_api.js");

const AlphaVantage = require("./alphavantage");
const alpha = new AlphaVantage(globals.alphavantage_key);

const CoinGecko = require("coingecko-api");
const cg = new CoinGecko();


// TODO: rewrite to use quote server


// TODO: make work with fiat currencies too
// https://www.alphavantage.co/documentation/#fx-intraday
const fiatCurrencies = [
    "aed","afn","all","amd","ang","aoa","ars","aud","awg","azn","bam","bbd","bdt",
    "bgn","bhd","bif","bmd","bnd","bob","brl","bsd","btn","bwp","bzd","cad","cdf",
    "chf","clf","clp","cnh","cny","cop","cup","cve","czk","djf","dkk","dop","dzd",
    "egp","ern","etb","eur","fjd","fkp","gbp","gel","ghs","gip","gmd","gnf","gtq",
    "gyd","hkd","hnl","hrk","htg","huf","idr","ils","inr","iqd","irr","isk","jep",
    "jmd","jod","jpy","kes","kgs","khr","kmf","kpw","krw","kwd","kyd","kzt","lak",
    "lbp","lkr","lrd","lsl","lyd","mad","mdl","mga","mkd","mmk","mnt","mop","mro",
    "mru","mur","mvr","mwk","mxn","myr","mzn","nad","ngn","nok","npr","nzd","omr",
    "pab","pen","pgk","php","pkr","pln","pyg","qar","ron","rsd","rub","rur","rwf",
    "sar","sbdf","scr","sdg","sek","sgd","shp","sll","sos","srd","syp","szl","thb",
    "tjs","tmt","tnd","top","try","ttd","twd","tzs","uah","ugx","usd","uyu","uzs",
    "vnd","vuv","wst","xaf","xag","xau","xcd","xdr","xof","xpf","yer","zar","zmw",
    "zwl"
];

let coins = { };

// populate coins dict with symbols & ids
async function loadCoinSymbols() {
    let data = await cg.coins.list();
    if (!data.success)
        console.error(Error("CoinGecko api failed to get coins list!!!"));

    coins.timestamp = Date.now();
    let coin_symbols = {};
    data.data.forEach(c => {


        // overlapping physical vs crypto currency symbol
        if (fiatCurrencies.includes(c.id.toLowerCase()))
            console.log(`WARNING: Crypto symbol overlaps fiat symbol (${c.symbol})`);

        // overlapping id
        if (coins[c.id])
            console.log("overlapping coin id:", c.symbol, coin_symbols[c.id], coins[c.id], c.id);

        coin_symbols[c.id] = c.symbol;
        coins[c.id] = c.id;
    });
}
//
loadCoinSymbols();
// check for new coins daily
setInterval(loadCoinSymbols, 24 * 60 * 60 * 1000);


let cgHistoricData = {
    // same contents as avHistoricData
};
let avHistoricData = {
    // ^
};

async function preCache() {
    // prevent things from expiring
    for (const sym in avHistoricData)
        avHistoricData[sym].ts -= globals.cache_period;
    for (const sym in cgHistoricData)
        cgHistoricData[sym].ts -= globals.cache_period;
    const proms = Object.keys(avHistoricData).map(historicData)
          .concat(Object.keys(cgHistoricData).map(historicData));
    await Promise.all(proms);

    // shift back to way started
    for (const sym in avHistoricData)
        avHistoricData[sym].ts += globals.cache_period;
    for (const sym in cgHistoricData)
        cgHistoricData[sym].ts += globals.cache_period;
}

// delete old entries
// memory leaks
setInterval(function manageCache() {
    // only keep data < 1h old
    for (const sym in cgHistoricData)
        if (Date.now() - cgHistoricData[sym].ts > 60 * 60 * 1000)
            delete cgHistoricData[sym];
    for (const sym in avHistoricData)
        if (Date.now() - avHistoricData[sym].ts > 60 * 60 * 1000)
            delete avHistoricData[sym];

// every 6hrs
}, 6 * 60 * 60 * 1000);


//
async function historicData(symbol) {

    symbol = symbol.toString().toLowerCase();
    if (coins[symbol]) {
        // try to read from cache
        if (cgHistoricData[symbol] && Date.now() - cgHistoricData[symbol].ts < 60 * 60 * 1000)
            return cgHistoricData[symbol];

        let d = await cg.coins.fetchMarketChart(coins[symbol], { days: "14" });
        const price = d.data.prices,
            marketCap = d.data.market_caps,
            totalVolume = d.data.total_volumes;

        if (Object.keys(price).length != Object.keys(marketCap).length || Object.keys(totalVolume).length != Object.keys(marketCap).length)
            console.error("CoinGecko gave invalid time series!!!!");


        let price_tl = {}, mcap_tl = {}, tvol_tl = {};
        for (let i = 0; i < price.length; i++) {
            price_tl[price[i][0]] = price[i][1];
            mcap_tl[marketCap[i][0]] = marketCap[i][1];
            tvol_tl[totalVolume[i][0]] = totalVolume[i][1];
        }

        cgHistoricData[symbol] = {
            ts: Date.now(),
            price: price_tl,
            marketCap: mcap_tl,
            volume: tvol_tl,
        };
        return cgHistoricData[symbol];
    }

    try {
        //
        if (fiatCurrencies.includes(symbol)) {
            if (avHistoricData[symbol] && Date.now() - avHistoricData[symbol].ts < 60 * 60 * 1000)
                return avHistoricData[symbol];

            const hist = AlphaVantage.polish(await alpha.get({
                function: "FX_INTRADAY",
                from_symbol: symbol,
                to_symbol: "USD",
                interval:"60min",
                outputsize: "full",
            }))["Time Series FX (60min)"];

            let open_tl = {}, close_tl = {}, volume_tl = {}, high_tl = {}, low_tl = {};
            for (const ts in hist) {
                const ms = Date.parse(ts);
                close_tl[ms] = hist[ts].close;
                /*
                open_tl[ms] = hist[ts].open;
                high_tl[ms] = hist[ts].hi// check out gh;
                low_tl[ms] = hist[ts].low;
                */
            }

            avHistoricData[symbol] = {
                ts: Date.now(),
                price: close_tl,
                /*
                volume: volume_tl,
                open: open_tl,
                close: close_tl,
                low: low_tl,
                high: high_tl,
                */
            };
            return avHistoricData[symbol];
        }
    } catch (e) { // check out
        console.error(e);
        throw e;
    }
    throw Error("Symbol not found");
}

// get currnet price
async function quote(symbol) {
    symbol = symbol.toLowerCase();
    const symbolType = coins[symbol] ? "crypto" : "fiat";
    try {
        return await quoteApi.live(symbolType, symbol);
    } catch(e) {
        
    }
}

// get price on past date
async function historicQuote(symbol, ts) {
    const age = Date.now() - ts;
    // less than 1 ago (or future) get live quote
    if (age < 1000)
        return quote(symbol);

    const symbolType = coins[symbol] ? "crypto" : "fiat";
    return await quoteApi.historic(symbolType, symbol, ts);

}

module.exports = {
    historicData, // price timeline
    quote, // current price
    historicQuote, // past price
    preCache,
};
