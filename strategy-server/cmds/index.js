

const modules = [
    require("./av_tech"),   // alphavantage technical indicators
    require("./compare"),   // cmp 2 vals
    require("./date"),      // date, now
    require("./eval"),      // parse str expression
    require("./extensions"),// externally hosted cmds
    require("./gnews"),     // google news ?
    require("./literal"),   // literals and constants
    require("./logic"),     // 
    require("./match"),     // regex + feed
    require("./math"),      // 
    require("./mentions"),  // fuzzywuzzy + feed
    require("./misc"),      // 
    require("./news"),      // 
    require("./price"),     // 
    require("./rss"),       //  
    require("./scrape"),    // 
    require("./sector"),    // 
    require("./twitter"),   // twitter_user, twitter_search
    require("./stoploss"),  // stoploss
];

const fields = [ "meta", "cmds", "timeline" ];


module.exports = {};
for (const field of fields) {
    module.exports[field] = {};
    for (const cmd of modules)
        Object.assign(module.exports[field], cmd[field] || {});
}