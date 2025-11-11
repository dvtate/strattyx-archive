const debug = require("debug")("twit:user-feed");
const db = require("../db");
const timeline = require("./timeline");
const { twitHomeTimeline } = require("../twit");

const DEBUG_WARNINGS = false;

async function getUserFeed(username, lookback) {
    // check tracking table
    const resp = await db.queryProm(
        "SELECT followType FROM twitterUserTrackers WHERE username=?",
        [username],
        true
    );
    if (resp instanceof Error)
        throw resp;
    const trackType = resp[0];
    const oldestDate = Date.now() - lookback;

    // not tracking this user yet, add them to db and start following them on Twitter
    if (!trackType) {
        // we must follow the user before peeking into their timeline
        const follow = await twitHomeTimeline.post(
            "friendships/create",
            { screen_name: username, follow: true }
        );

        // get their feed and add posts to database
        const recentPosts = await timeline.fetchUserFeed(username);
        debug("Initial load of %d posts by @%s", recentPosts.length, username);
        if (recentPosts.length) {
            const values = db.arrayToSqlValues(recentPosts.map(post => [post.screen_name, post.text, post.date, post.tweetId]));
            const checkInsertFeed = await db.queryProm(`REPLACE INTO twitterFeed (username, postBody, ts, tweetId) VALUES ${values}`);
            if (checkInsertFeed instanceof Error) throw checkInsertFeed;
            if (DEBUG_WARNINGS && checkInsertFeed.warningCount) {
                const getWarnings = await db.queryProm('SHOW WARNINGS');
                const messages = getWarnings.map(row => row.Message);
                debug("Warnings:", messages);
                for (const message of messages) {
                    const findRow = message.match(/ at row (\d+)$/);
                    if (!findRow) continue;
                    const row = Number(findRow[1]);
                    if (!row) continue;
                    debug("Row %d:", row, recentPosts[row - 1]);
                }
            }
        }

        // add user to tracking table
        const checkInsertUser = await db.queryProm(
            "INSERT INTO twitterUserTrackers (username, userId, followType) VALUES (?, ?, 'follow')",
            [ username, follow.data.id ]
        );
        if (checkInsertUser instanceof Error) throw checkInsertUser;
    }

    // read posts from database
    const feed = await db.queryProm(
        `SELECT username, ts, postBody, CAST(tweetId as char) tweetId
        FROM twitterFeed
        WHERE username=? AND ts > ?
        ORDER BY ts DESC`,
        [username, oldestDate]);
    if (feed instanceof Error) throw feed;
    return feed.map(t => ({
        meta: {
            link: `https://twitter.com/${t.username}/status/${t.tweetId}`,
            date: t.ts,
        },
        text: t.postBody,
    }));
}

module.exports = getUserFeed;