
// because twitter api is mentally challenged, for now I'll use twitrss

const rss = require("./rss");
const globals = require("../globals");


// kinda laggy
// twitter api might be better if price isnt insane
function getSearchFeedRss(query) {
    return rss.getFeed("https://twitrss.me/twitter_search_to_rss/?term="
        + encodeURIComponent(query), "title");
}

function getUserFeedRss(user) {
    return rss.getFeed("https://www.twitrss.me/twitter_user_to_rss/?user="
        + encodeURIComponent(user), "title");
}

/// twitter api needed for historic data
const Twit = require("twit");

let client = new Twit(require("../globals").twitter_auth);

let user_tl_cache = {},
    user_tl_cache_ts = 0;

async function preCache() {
    if (Date.now() - user_tl_cache_ts > globals.cache_period) {
        const proms = Object.keys(user_tl_cache).map(user => getUserTimeline(user).catch(() => undefined));
        await Promise.all(proms);
    }
    user_tl_cache_ts = Date.now();
}

//
async function resetCache() {
    user_tl_cache = { };
    user_tl_cache_ts = 0;
    search_hist_cache = { };
}

//
async function getUserTimeline(user, count) {
    if (!user_tl_cache[user] || count > 100 || Date.now() - user_tl_cache_ts > globals.cache_period)
        user_tl_cache[user] = await client.get("statuses/user_timeline", {
             screen_name: user, trim_user: true,
             tweet_mode: "extended", count: count || 40 });
    return user_tl_cache[user];
}
// fetch user's last `count` posts
async function getUserFeed(user, count) {
// TODO: if count > 200, poll again to get more

    try {
        let tl = await getUserTimeline(user, count);
        return tl.data.map(tweet => {
            return {
                meta: {
                    date: Date.parse(tweet.created_at),
                    link: `https://twitter.com/${user}/status/${tweet.id_str}`,
                    source: '@' + user,
                },
                text: tweet.full_text
            };
        });
    } catch (e) {
        return await getUserFeedRss(user);
    }
}

let search_hist_cache = {};

// generate feed array for all posts over time period
// could get expensive...
async function getSearchFeedHist(query, period) {
    function toDateString(date_ms) {
        const d = new Date(date_ms);
        return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    }
    const range = period.map(toDateString);
    if (search_hist_cache[query + range])
        return search_hist_cache[query + range];

    const ret = await client.get('search/tweets', { tweet_mode: "extended", count: 3000,
        q: `${query} since:${range[0]} until:${range[1]}`, });

    return search_hist_cache[query + range] = ret;
}


async function getSearchFeed(query) {
    const ret = await client.get("search/tweets", {
        tweet_mode: "extended", q: query,
    });

    return ret.data.statuses.map(s => ({
        meta: {
            link: `https://twitter.com/${s.user.screen_name}/${s.id_str}`,
            date: Date.parse(s.created_at),
        },
        text: s.full_text,
    }));

}

module.exports = {
    getSearchFeed: getSearchFeed,
    getUserFeedHist: getUserFeed,
    getUserFeed: getUserFeedRss,
    getSearchFeedHist: getSearchFeedHist,
    preCache: preCache,
    resetCache: resetCache
};
