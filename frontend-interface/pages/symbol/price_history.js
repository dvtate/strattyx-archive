const globals = require("../../globals");
const debug = require("debug")("frontend:symbol:price-hist");
const AlphaVantage = require("../../api/alphavantage");
const av = new AlphaVantage(globals.alphavantage_key);

const CoinGecko = require("coingecko-api");
const cg = new CoinGecko();


// delete old entries
// stop memory leaks
setInterval(function manageCache() {
    // only keep data < 1h1m old
    for (const sym in cgHistoricData)
        if (Date.now() - cgHistoricData[sym].ts > 60 * 60 * 1000 + 60 * 1000)
            delete cgHistoricData[sym];
    for (const sym in avHistoricData)
        if (Date.now() - avHistoricData[sym].ts > 60 * 60 * 1000 + 60 * 1000)
            delete avHistoricData[sym];
    for (const sym in eqHistoricData)
        if (Date.now() - eqHistoricData[sym].ts > 60 * 60 * 1000 + 60 * 1000)
            delete eqHistoricData[sym];

// every 6hrs
}, 6 * 60 * 60 * 1000);


let cgHistoricData = {
    // cache
};
let avHistoricData = {
    // ^
};
let eqHistoricData = {
    // ^
};

// gives historic data for given symbol
module.exports.data = async (req, res) => {
    let symbol = req.query.q
    let asset = req.params.asset;
    if (!symbol || !asset)
        return res.status(400).send("missing symbol query or asset param");

    symbol = symbol.toLowerCase();
    asset = asset.toLowerCase();

    try {
        if (asset == "crypto") {
            // try to read from cache
            if (cgHistoricData[symbol] && Date.now() - cgHistoricData[symbol].ts < 60 * 60 * 1000)
                return res.json(cgHistoricData[symbol]);

            let d = await cg.coins.fetchMarketChart(symbol, { days: "14" });
            const price = d.data.prices,
                marketCap = d.data.market_caps,
                totalVolume = d.data.total_volumes;

            if (Object.keys(price).length != Object.keys(marketCap).length || Object.keys(totalVolume).length != Object.keys(marketCap).length)
                debug("CoinGecko gave invalid timeseries?!");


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
            return res.json(cgHistoricData[symbol]);

        } else if (asset == "fiat") {
            if (avHistoricData[symbol] && Date.now() - avHistoricData[symbol].ts < 60 * 60 * 1000)
                return res.json(avHistoricData[symbol]);

            const hist = AlphaVantage.polish(await av.get({
                function: "FX_INTRADAY",
                from_symbol: symbol,
                to_symbol: "USD",
                interval:"60min",
                outputsize: "full",
            }))["Time Series FX (60min)"];

            let close_tl = {}; //, open_tl = {}, volume_tl = {}, high_tl = {}, low_tl = {};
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
            return res.json(avHistoricData[symbol]);

        } else if (asset == "equity") {

            // try to read from cache
            if (eqHistoricData[symbol] && Date.now() - eqHistoricData[symbol].ts < 60 * 60 * 1000)
                return res.json(eqHistoricData[symbol]);

            const hist = av.polish(await av.get({
                function: "TIME_SERIES_INTRADAY",
                symbol: symbol,
                interval: "60min",
                outputsize: "compact",
            }))["Time Series (60min)"];

            let open_tl = {}, close_tl = {}, volume_tl = {}, high_tl = {}, low_tl = {};
            for (const ts in hist) {
                const ms = Date.parse(ts);
                close_tl[ms] = hist[ts].close;
                volume_tl[ms] = hist[ts].volume;
                open_tl[ms] = hist[ts].open;
                high_tl[ms] = hist[ts].high;
                low_tl[ms] = hist[ts].low;
            }

            eqHistoricData[symbol] = {
                ts: Date.now(),
                price: close_tl,
                volume: volume_tl,
                open: open_tl,
                close: close_tl,
                low: low_tl,
                high: high_tl,
            };

            return res.json(eqHistoricData[symbol]);

        } else {
            return res.status(400).send("asset " + asset + " not found");
        }

    } catch (e) {
        debug(e);
        return res.status(500).send("error occured, possibly invalid symbol");
    }
}

const fs = require("fs");
const request = require("request-promise-native");

const embedHtmlTemplate = fs.readFileSync("pages/templates/price_graph_card.html").toString();
module.exports.embed = async (req, res) => {
    if (!req.params.asset || !req.query.q)
        res.status(400).send("missing asset or q");

    res.send(embedHtmlTemplate.replace('{{historic_data}}',
        await request(`http://127.0.0.1/symbol/quote/${
            req.params.asset}/history?q=${req.query.q}`)));

};
