const debug = require("debug")("twit:timeline");
const { twitUserTimeline } = require("../twit");

// try to get timeline via twitter api
async function fetchTwitterUserTimeline(screen_name) {
    const oldestDesired = Date.now() - 1000 * 60 * 60 * 24 * 30; // 1 month max
    let oldestTweetIdStr;
    let fullset = [];

    let retriesLeft = 1;
    for (; ;) {
        const response = await tryClients(screen_name, oldestTweetIdStr);
        const { data } = response;
        debug("Received %d old @%s tweets", data.length, screen_name);
        if (!data.length) {
            if (--retriesLeft < 0) break;
            continue;
        }
        retriesLeft = 1;

        const set = data.map(tweet => ({
            screen_name,
            tweetId: tweet.id_str,
            text: tweet.full_text,
            date: Date.parse(tweet.created_at)
        }));
        fullset = fullset.concat(set);
        const oldestTweetId = set.map(d => BigInt(d.tweetId)).reduce((p, c) => p ? (c < p ? c : p) : c) - BigInt(1);
        oldestTweetIdStr = oldestTweetId.toString();
        const oldestDate = set.map(d => d.date).reduce((p, c) => p ? (c < p ? c : p) : c);
        if (oldestDate <= oldestDesired) break;
    }
    return fullset;
}

async function tryClients(screen_name, max_id) {
    try {
        return twitUserTimeline.get(
            "statuses/user_timeline",
            {
                screen_name,
                max_id,
                count: 200,
                tweet_mode: "extended",
                exclude_replies: true,
                include_entities: false,
                trim_user: true,
            }
        )
    } catch (e) {
        debug("UserTimeline account failed: %s", e.message);
        return { data: [] }
    }
}

// fetch the most posts we can from user
// pull from internet
async function fetchUserFeed(user) {
    try {
        return await fetchTwitterUserTimeline(user);
    } catch (e) {
        debug("timeline/fetchUserFeed:", e);
        return [];
    }
}

module.exports = { fetchUserFeed };