
const request = require("request-promise-native");

const terms = [
    "trump", "china", "war", 
    "economy", "tech", "impeach,impeachment",
    "condemn", "middle east", "auto", 
    "riot", "hong kong", "green", 
    "climate", "activist", "action", 
    "production", "cop", "conspiracy",
    "2020,democrat,candidate",

];
// 
const stockSymbols = [
    "aapl", "tsla", "sunw", "sunw", "vivint", 
];

const twitterUsers = {
    "elonmusk" : [ 'tsla', ],
    "realDonaldTrump" : stockSymbols,
    "tim_cook" : [ 'aapl' ],
};

const record = {
    /*
        symbol+JSON.stringify(conds) : percentGains
    */
};

function findBest() {

}

function calcGains() {

}

// generate a random condition
function genCond() {
    // do we include a twitter condition?
    const twtr = Math.random() < 0.5;
    const nTerms = Math.ceil(Math.random() * 3); 
    const cond;
}

