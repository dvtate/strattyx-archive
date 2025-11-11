const request = require("request");

request("http://api.strattyx.work/strategy/preview/new", { method: "POST",
    json: {
    //buyCondition: "\"WORLD\" gnews_topic [\"trump\"] mentions",
    //sellCondition: "\"realDonaldTrump\" twitter_user [\"economy\"] mentions",


    conditions: [
        "\"WORLD\" gnews_topic [\"trump\"] mentions",
        "\"realDonaldTrump\" twitter_user [\"economy\"] mentions"
    ],
    symbol: "btc",
    symbolType: "coin",

}}, (err, resp, body) => {
    console.log(resp, err, body);

    if (!err) {
        setTimeout(request, 10000,
            "http://api.strattyx.work/strategy/preview/get/" + body,
            (err, resp, body) => {
                console.log(body);
            });
    }
});

/*
req.body = {
    enterprise: false,
    buyCondition: "condition expr",
    sellCondition: "condition expr",
    buyQuantity: 5,
    sellQuantity: 5,
    buyUnit: "shares",
    sellUnit: "shares",
    symbol: "APPL",
    symbolType: "equity" || "coin",
}
*/
