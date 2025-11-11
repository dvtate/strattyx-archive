const tlParse = require("../parse/timeline_parse");


const testConditions = [
    "1 2 +",
    "\"dvtate0\" twitter_user [\"computer\"] mentions",
    'now "kwd" exchange now "eur" exchange / now "4days" date - "kwd" exchange now "3days" date - "eur" exchange / - now "kwd" exchange now "eur" exchange / / 0.3 > now "kwd" exchange now "cad" exchange / 4 > or',
    '{"publisher":"cnn"} news ["trump"] mentions',
    'now "aapl" price now "5mins" date - "aapl" price - now "aapl" price / 0.05 >'
];


testConditions.forEach(cond =>
    tlParse(cond, [ Date.now() - 1000 * 60 * 60 * 24 * 3, Date.now() ]).then(() => console.log("test passed")).catch(console.error));
