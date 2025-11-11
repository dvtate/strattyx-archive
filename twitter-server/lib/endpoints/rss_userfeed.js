const debug = require("debug")("twit:userfeed");
const globals = require("../globals");
const rss = new (require("rss-parser"))();

// TODO: cache processed feeds and not raw feed data (saves ram+cpu)

/* command from chron/cmds/rss.js
    "url" "key" rss
*/

// TODO: optimization: could use db to track rss urls usedu
// TODO: modify cache to keep one-week old posts so that historical data can be used in strat market

// cache feed data
let rss_cache = {
    /*
    "timestamp":
    "rss_url" : feed_data,
    "rss_url" : feed_data,
    ...
    */
};
let cache_ts = 0;

// can re-cache feeds used in previous cycle to improve performance
async function preCache() {
    const feed_reqs = Object.keys(rss_cache).map(link => getRss(link));
    await Promise.all(feed_reqs);
    cache_ts = Date.now();
}
module.exports.preCache = preCache;


// get rss feed (note: cacheing)
async function getRss(link, noCache) {

    try {
        // data is outdated, throw it out...
        if (!noCache || cache_ts - Date.now() > globals.cache_period) {
            rss_cache = {};
            cache_ts = Date.now();
        }

        return rss_cache[link]
            || (rss_cache[link] = await rss.parseURL(link));

    } catch (e) {
        debug("rss error:", e);
        return { items: [] };
    }
}

// filter out all item members except those in the list of keys
function findKeys(feed, keys) {

    keys = keys.map(k => k.toLowerCase());
    feed.items = feed.items.map(item => {
        let ret = {};

        Object.keys(item)
            .filter(k => {
                const kl = k.toLowerCase();
                return keys.some(key => kl.match(key));
            }).forEach(k => ret[k] = item[k]);

        return ret;
    });

    return feed;
}

// read a feed and get content back in format expected from api endpoint
async function getFeed(link, key) {

    let feed;
    try {
        feed = await getRss(link);
    } catch (e) {
        debug("getFeed error", e);
        return [];
    }

    const feed_cpy = findKeys(
        JSON.parse(JSON.stringify(feed)),
        key instanceof Array ? key : [ key ]);

    return feed_cpy.items.map((item, i) => {
        return {
            meta: {
                link: feed.items[i].link || feed.items[i].url,
                title: feed.items[i].title,
                date: Date.parse(feed.items[i].pubDate || feed.items[i].updated || feed.items[i].date) || undefined,
                description: feed.items[i].description || feed.items[i].summary,
            },
            // concat elements
            text: Object.keys(item).reduce((a, v) => a + item[v], ""),
        };
    });
}



function getUserFeedRss(user) {
    return getFeed("https://www.twitrss.me/twitter_user_to_rss/?user="
        + encodeURIComponent(user), "title");
}


module.exports.getUserFeedRss = getUserFeedRss;