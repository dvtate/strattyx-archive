const db = require("../db");
const debug = require("debug")("quote:quote");
const { trackEquity } = require("../track/equity");
const { trackCrypto } = require("../track/crypto");
const { trackFiat } = require("../track/fiat");
const { getLiveQuoteMemory, saveLiveQuoteMemory } = require("../quote-memory/memory-live");
const { recordEvent } = require("../track/track");
const track = {
    equity: trackEquity,
    crypto: trackCrypto,
    fiat: trackFiat,
}

/**
 * @private
 * This will store promises to quotes, while they are being processed by another thread in
 * the node event loop.
 */
const cacheSemaphore = {};

/**
 * Handles **GET** `/quote/:assetClass/:symbol`
 * Gets live quote for a given symbol.
 *
 * @param {Express.Request}  req
 * @param {Express.Response} res
 */
module.exports = async (req, res) => {
    const { assetClass, symbol } = req.params;
    const { noTrack } = req.query;
    /* istanbul ignore next */
    if (assetClass !== "equity" && assetClass !== "crypto" && assetClass !== "fiat") {
        return res.status(400).send(`Unknown asset class "${assetClass}", possible options are: equity, crypto or fiat.`)
    }
    /* istanbul ignore next */
    if (!symbol) return res.status(400).send("Symbol is required");
    const symbolLower = symbol.toLowerCase();

    recordEvent("api", assetClass);
    return seqGetSymbol(assetClass, symbolLower, noTrack)
        .then(quote => {
            if (quote) {
                debug("Replying %o to %s", quote, `GET /quote/${assetClass}/${symbol}`);
                res.send(quote)
            } else {
                recordEvent("api", assetClass, "fail");
                res.status(500).send("Error obtaining quote")
            }
        })
        .catch(() => {
            recordEvent("api", assetClass, "fail");
            res.status(500).send("Error obtaining quote")
        });
}

/**
 * Returns a promise of a quote. If there is already a promise pending for the same
 * quote (assetClass+symbol), it will just return that same promise, therefore when
 * the promise is resolved all threads will unblock and receive the same quote.
 *
 * @param {string} assetClass
 * @param {string} symbol
 *
 * @return {Promise<object>} always returns a promise
 */
const seqGetSymbol = (assetClass, symbol, noTrack) => {
    const key = assetClass + symbol;
    if (cacheSemaphore[key]) return cacheSemaphore[key];

    // This part of the code will not be entered twice at the same time for the same symbol.
    // Race conditions should not happen since the event loop has no reason to yield the
    // exeution of the code between the check above (if (cacheSemaphore[key])) and the
    // setting of the cache below (cacheSemaphore[key] = p).

    let resolve;
    let reject;
    // we can't just run the code below inside the callback function because we must save,
    // as soon as possible, the promise to the cacheSemaphore hash. Otherwise the event loop
    // might just give another thread the way and we reenter the code. So we have to just
    // save the resolve and reject functions to a local variable, and as soon as possible save
    // the promise we created into the cacheSemaphore hash.
    const p = new Promise((res, rej) => { resolve = res, reject = rej }); // create a promise
    cacheSemaphore[key] = p; // puts the promise in the cache semaphore, so that consecutive
    // requests will just get this same promise back.

    if (!noTrack) {
        // let's go ahead and mark this symbol as being used
        db.query("REPLACE INTO quoteTracking (assetClass, symbol, lastUsed) VALUES (?, ?, NOW())",
            [assetClass, symbol]);
    }

    // check if we have a fresh quote in memory
    const fromMemory = getLiveQuoteMemory(assetClass, symbol);
    // we only get it if fresh, so no need to check ts here
    if (fromMemory) {
        resolve(fromMemory); // resolves the promise for everyone that is waiting
        delete cacheSemaphore[key]; // clears the path for the next request to enter here
        return p; // returns the (now resolved) promise to the FIRST thread that requested it
    }

    // not using await here to not mix too much callbacks and await syntax
    return track[assetClass](symbol)
        .then(quote => {
            if (quote) {
                saveLiveQuoteMemory(assetClass, symbol, quote);
                recordEvent("api", assetClass, "miss");
            }
            resolve(quote); // resolves the promise to everyone that is waiting
            delete cacheSemaphore[key]; // clears the path for the next request to enter here
            return p; // returns the (now resolved) promise to the FIRST thread that requested it
        })
        .catch(/* istanbul ignore next */() => {
            debug("Did not receive response for %s/%s", assetClass, symbol);
            reject("Error obtaining quote");
            delete cacheSemaphore[key]
            return p; // returns the (now rejected) promise to the FIRST thread that requested it
        })
}
