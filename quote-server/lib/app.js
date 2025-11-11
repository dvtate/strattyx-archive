const express = require('express')
const bodyParser = require('body-parser')

const app = express()
    .use(bodyParser.json({ limit: '1mb' }))

    // gives the quote that is closes to specified time
    .get("/quote/:assetClass/:symbol/:time", require("./server/quote-historic.js"))

    // gives the quote history from start to end
    .get("/history/:assetClass/:symbol", require("./server/history.js"))

    // : live quote 30seconds caching
    .get("/quote/:assetClass/:symbol", require("./server/quote.js"))

module.exports = app;
