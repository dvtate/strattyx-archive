const { trackCrypto } = require("./crypto");
const { trackEquity } = require("./equity");
const { trackFiat } = require("./fiat");
const { printStats } = require("./track");

/**
 * Loops every 60 seconds and calls the live tracking functions for
 * each asset class. This is the main monitoring process.
 */
const chron = () => {
    printStats();
    trackCrypto();
    trackEquity();
    trackFiat();

    return setTimeout(chron, 1000 * 60);
}

module.exports = chron;
