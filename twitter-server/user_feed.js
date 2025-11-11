const db = require("./db");
const timeline = require("./timeline");


async function getUserFeed(username, lookback) {
    // check tracking table
    
    const resp = await db.queryProm("SELECT followType FROM twitterUserTrackers WHERE username=?", [ username ], true);
    const trackType = resp[0];

    let feed;
    
    // not tracking this user yet, add them to db
    if (!trackType) {
        // add user to tracking table
        await db.queryProm("INSERT INTO twitterUserTrackers (username, followType) VALUES (?, 'follow');", [ username ], false);

        // get their feed and add posts to database
        feed = await timeline.fetchUserFeed(username, lookback * 2); // 2x lookback here (warmup costs)
        for (const post of feed)
            await db.queryProm("INSERT INTO twitterFeed (username, postBody, ts, tweetId) VALUES (?,?,?,?);",
                [ username, post.text, post.meta.ts || Date.now(), post.meta.link.split("/status/")[1] || NULL ], false);

    } else {
        // read posts from database
        feed = await db.queryProm("SELECT * FROM twitterFeed WHERE ts > UNIX_TIMESTAMP() * 1000 - ?", []);
        feed = feed.map(t => ({
            meta: {
                link: `https://twitter.com/${t.username}/status/${t.tweetId}`,
                date: t.ts,
            },
            text: t.postBody
        }));
    }

    return feed;
}

module.exports = getUserFeed;