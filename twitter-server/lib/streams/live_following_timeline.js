const debug = require("debug")("twit:stream");
const { twitHomeTimeline } = require("../twit");
const { queryProm, arrayToSqlValues } = require("../db");
const { restart } = require("../streams/track");
const { onNewTweet } = require("./event");

function startReceivingTimelineUpdates() {
    return setInterval(checkTimelineUpdates, 1000 * 60 * 1.5);
}

async function checkTimelineUpdates() {
    try {
        const getCount = await queryProm("SELECT COUNT(1) total FROM twitterUserTrackers WHERE followType='follow'", [], true);
        if (getCount instanceof Error) throw getCount;
        const [{ total }] = getCount;
        if (!total) return;

        const getLastTweet = await queryProm("SELECT CAST(lastTweetId as char) lastTweetId FROM twitterSubscription", [], true);
        if (getLastTweet instanceof Error) throw getLastTweet;
        const [{ lastTweetId }] = getLastTweet;

        let maxTweetId = BigInt(lastTweetId);
        let oldestTweetId;
        let count = 0;
        for (; ;) {
            const { data } = await tryClients(lastTweetId, oldestTweetId ? oldestTweetId.toString() : undefined);
            if (!data.length) break;
            debug("Received %d new tweets: %s", data.length, data.map(t => `@${t.user.screen_name}`).join(','));

            count += data.length;

            const values = arrayToSqlValues(data.map(tweet => [tweet.id_str, tweet.user.screen_name, tweet.full_text, Date.parse(tweet.created_at)]));
            await queryProm(`REPLACE INTO twitterFeed (tweetId, username, postBody, ts) VALUES ${values}`);
            maxTweetId = data.map(d => BigInt(d.id_str)).reduce((p, c) => c > p ? c : p, maxTweetId);
            oldestTweetId = data.map(d => BigInt(d.id_str)).reduce((p, c) => c < p ? c : p, maxTweetId) - BigInt(1);
            data.forEach(tweet => onNewTweet(tweet.id_str, tweet.user.screen_name));
        }
        if (count) {
            await queryProm("UPDATE twitterSubscription SET lastTweetId=?", [maxTweetId]);
            debug("Loaded a total of %d tweets", count);
        }

        if (total >= 10) {
            debug("Follow queue has %d users, flushing them to the stream", total);
            restart();
        }
    } catch (e) {
        if (e.message !== "Rate limit exceeded")
            debug("live_following_timeline/checkTimelineUpdates:", e);
    }
}

async function tryClients(since_id, max_id) {
    try {
        return twitHomeTimeline.get(
            "statuses/home_timeline",
            { max_id, since_id, count: 200, tweet_mode: "extended", exclude_replies: true, include_entities: false }
        );
    } catch (e) {
        debug("HomeTimeline account failed: %s", e.message);
        return { data: [] };
    }
}

module.exports = { startReceivingTimelineUpdates };