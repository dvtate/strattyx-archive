const axios = require("axios");
const debug = require('debug')('frontend:symbol')
const db = require("../../db");
const { quote_base_url } = require("../../globals");

module.exports = async (req, res) => {
    const asset = req.params.asset
    /* istanbul ignore next */
    if (asset !== "equity" && asset !== "crypto" && asset !== "fiat") {
        return res.status(400).send(`Invalid asset "${asset}"; Asset must be "equity" or "crypto" or "fiat"`)
    }
    const symbol = req.query.q.toLowerCase()

    if (asset === "crypto") {
        const coinInfo = await db.queryProm(`SELECT low_24h, high_24h FROM cryptoMarkets
            WHERE coingeckoSymbolId=?`,
            [symbol], true);
        /* istanbul ignore next */
        if (coinInfo instanceof Error) {
            return res.status(500).send(coinInfo.message)
        }
        if (!coinInfo.length) {
            debug("SymbolId '%s' not found", symbol);
            return res.status(400).send("SymbolId not found")
        }
        return res.json({
            quoteLow24h: coinInfo[0].low_24h,
            quoteHigh24h: coinInfo[0].high_24h
        });
    }

    if (asset === "equity") {
        const apiCall = await axios.get(`${quote_base_url}/quote/${asset}/${symbol}`)
            .then(resp => resp.data)
            .catch(/* istanbul ignore next */ error => {
                debug("Error from Quote Server: %O", error.response.data || error.message);
                return
            })
        if (!apiCall) return res.status(400).send(`Error quoting equity ${symbol}`);

        return res.send({
            quotePrice: apiCall.price,
            quoteEvent: "Price",
        })
    }

    if (asset === "fiat") {
        /* istanbul ignore next */
        if (symbol === "usd")
            return res.send({ quotePrice: "1.00000000" })

        const apiCall = await axios.get(`${quote_base_url}/quote/${asset}/${symbol}`)
            .then(resp => resp.data)
            .catch(/* istanbul ignore next */ error => {
                debug("Error from Quote Server: %O", error.response.data || error.message);
                return
            })
        if (!apiCall)
            return res.status(400).send(`Error quoting forex ${symbol}`);

        return res.send({ quotePrice: apiCall.price })
    }
}
