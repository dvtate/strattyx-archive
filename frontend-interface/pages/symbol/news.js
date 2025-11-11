

const fs = require("fs");
const request = require("request-promise-native");
const debug = require("debug")('frontend:symbol:news');

const Gnews = require("node-gnews").Gnews;
const client = new Gnews();

const globals = require("../../globals");


let gnewsCache = {};


async function getGNews(symbol) {
    if (gnewsCache[symbol] && Date.now() - gnewsCache[symbol].ts < 2 * 60 * 60 * 1000)
        return gnewsCache[symbol].value;

    let articles = await client.search('$' + symbol);

    articles = articles.filter(a => a.thumbnailUrl)
        .sort((a, b) => Date.parse(b.pubDate) - Date.parse(a.pubDate));

    let ret = [];
    for (let i = 0; i < 3; i++)
        if (articles[i])
            ret.push({
                title: articles[i].title,
                date: articles[i].pubDate,
                publisher: articles[i].publisher,
                link: articles[i].link,
                img: articles[i].thumbnailUrl,
            });

    gnewsCache[symbol] = {
        ts: Date.now(),
        value: ret,
    };
    return ret;
}

/*
// TODO: make accept multiple arguments
async function newsmanQuery(args) {
    let url = globals.newsman_base_url + "/filter";
    let needAmp = false;
    for (const opt in args) {
        // python time is in seconds
        if (opt == "start" || opt == "end")
            args[opt] = Math.round(args[opt] / 1000);

        if (needAmp) {
            url += '&';
        } else {
            url += '?';
            needAmp = true;
        }

        if (args[opt] instanceof Array) {
            if (args[opt][0])
                url += `${opt}=${args[opt][0]}`;
            for (let i = 1; i < args[opt].length; i++)
                url += `&${opt}=${args[opt][i]}`;
        } else {
            url += `${opt}=${args[opt]}`;
        }
    }

    if (cache[url] && Date.now() - cache[url].ts < globals.cache_period)
        return cache[url].value;
    else
        return await fetchNews(url);
}
*/

module.exports.gnews = (req, res) => {
    getGNews(req.params.symbol)
    .then(articles => res.json(articles))
    .catch(e => {
        res.status(500).send("internal server error");
        debug("gnews error: ", e);
    });
};


const embedHtmlTemplate = fs.readFileSync("pages/templates/news_template.html").toString();
module.exports.embed = (req, res) => {

    getGNews(req.params.symbol)
    .then(articles => {
        debug("stock news");
        res.send(embedHtmlTemplate.replace("{{articles_json}}", JSON.stringify(articles)));
    }).catch(e => {
        res.status(500).send("");
        debug("embed error: ", e);
    });
};



let topEquityCache = [];
let topCryptoCache = [];

function loadCache() {

    // equity - most recent 20 articles from past week
    request(`${globals.newsman_base_url}/filter?topic=${
        encodeURIComponent("economy,macroeconomy,business")
        }&start=${Math.floor((Date.now() - 1000 * 60 * 60 * 24 * 7) / 1000)}&count=20`)
    .then(ret => {
        topEquityCache = JSON.parse(ret);

        // add logos
        for (let i = 0; i < topEquityCache.length; i++) {
            let url = topEquityCache[i].url.match(/https?:\/\/([^/]+)\/\S+/)[1];
            // no dates in the future (ie - economist)
            if (topEquityCache[i].date > Date.now() / 1000)
                topEquityCache[i].date = Date.now() / 1000;
            if (url)
                topEquityCache[i].img = "https://logo.clearbit.com/" + url;
            else
                debug("couldnt find domain name in: ", topEquityCache[i].url);
        }
    }).catch(e => debug("symbols/news.js/equity error: %s", e.message));

    // cryptopanic
    request(`https://cryptopanic.com/api/v1/posts/?auth_token=${
        globals.cryptopanic_key}`)
    .then(data => {
        data = JSON.parse(data);

        topCryptoCache = data.results.map(d => ({
            url: d.url,
            img: d.domain.match(/^r\//)
                ? "https://logo.clearbit.com/reddit.com"
                : "https://logo.clearbit.com/" + d.domain,
            date: (Date.parse(d.published_at) || Date.parse(d.created_at) || Date.now()) / 1000,
            title: d.title,
            source: d.domain,
            keywords: d.currencies ? d.currencies
                .map(c => c.code + ',' + c.slug)
                .join(',') : "",
        }));
    }).catch(e => debug("symbols/news.js/crypto error:", e.message));
}

loadCache();
setInterval(loadCache, 60 * 60 * 1000);


// gives business/economy news for equity and cryptopanic for crypto
module.exports.top = (req, res) => {
    if (req.params.asset != "equity" && req.params.asset != "crypto")
        res.status(400).send("invalid asset type " + req.params.asset);
    res.json(req.params.asset == "crypto"
        ? topCryptoCache : topEquityCache);
};

// export cache
module.exports.topCache = () => ({
    "equity" : topEquityCache, "crypto" : topCryptoCache,
});
