const globals = require("../globals");

const Gnews = require("node-gnews").Gnews;
const client = new Gnews();

// this key is registered for non-commercial so we need to change it soon!
const gnews_api_token = require("../globals").gnews_key;

// cacheing to avoid network latency
let topic_cache = {}, topic_cache_ts = 0;
let search_cache = {}, search_cache_ts = 0;

async function preCache() {
    //if (Date.now() - topic_cache_ts < globals.cache_period)
    //    return;
    let topic_proms = Object.keys(topic_cache).map(topic => getTopicFeed(topic));
    let search_proms = Object.keys(search_cache).map(q => getTopicFeed(q));

    await Promise.all(topic_proms);
    await Promise.all(search_proms);
}

async function resetCache() {
    topic_cache = search_cache = {};
    topic_cache_ts = search_cache_ts = 0;
}


function toFeed(article_array) {
    return article_array.map(a => {
        return {
            meta: {
                title: a.title,
                date: Date.parse(a.date || a.pubDate || a.publishedAt) || undefined,
                link: a.link || a.url,
                description: a.description || a.desc,
            },
            text: a.description || a.desc || a.title,
        };
    });
}


// topic from website
async function getTopicFeed(topic) {
    if (!topic_cache[topic] || Date.now() - topic_cache_ts > globals.cache_period)
        topic_cache[topic] = await client.headlines(topic || undefined);
    return toFeed(topic_cache[topic]);
}


// search results
async function getSearchFeed(search) {
    if (!search_cache[search] || Date.now() - search_cache_ts > globals.cache_period)
        search_cache[search] = await client.search(search || undefined);
    return toFeed(search_cache[search]);
}


//--------------------------------------------------
// BELOW THIS USES GNEWS API AND CAN INCUR COSTS
//--------------------------------------------------

const request = require("request-promise-native");

// TODO: use gnews api for historic data
async function getHistoricSearchFeed(search, min_date, max_date) {
    // gnews api wants dates in format: 1999-12-30
    function toDateString(date_ms) {
        const d = new Date(date_ms);
        return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    }
    // get api value
    const resp = await request(`https://gnews.io/api/v2/?q=${search}&token=${
        gnews_api_token}&mindate=${toDateString(min_date)}&maxdate=${toDateString(max_date)}`);
    return toFeed(JSON.parse(resp).articles);
}

async function getHistoricTopicFeed() {
    // no longer using gnews...
}

// 
module.exports = {
    getHistoricSearchFeed, getHistoricTopicFeed,
    getTopicFeed, getSearchFeed,
    preCache, resetCache,
}
