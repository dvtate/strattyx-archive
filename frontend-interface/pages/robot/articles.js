const db = require("../../db");
const twitter = require("./data/twitter");
const relevant_twitter_users = require("../../research/relevant_twitter_users");
const getTopNews = require("../symbol/news").topCache;
const express = require("express");
const router = express.Router();
const debug = require("debug")("frontend:robot:articles");

/*

CREATE TABLE articleTrainingQueue (
    articleId INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    symbol VARCHAR(32) NOT NULL,
    symbolType ENUM("equity", "crypto"),
    source VARCHAR(64), -- twitter user / article publisher
    link VARCHAR(128) NOT NULL,
    text VARCHAR(300) NOT NULL,
    UNIQUE(symbol, link)
);

CREATE TABLE articleTrainingResults (
    articleId INT UNSIGNED REFERENCES articleTrainingQueue,
    userId BIGINT UNSIGNED REFERENCES users,
    reaction ENUM("buy", "hold", "sell", "irrelevant") NOT NULL,
    date DATE NOT NULL
);

*/

// fixme: this will re-add articles already deemed as irrelevant
async function addFeedToQueue(asset, symbol, feed) {
    await db.queryProm("INSERT IGNORE into articleTrainingQueue (symbol, \
        symbolType, source, link, text) VALUES ?", [
        feed.map(e => [symbol, asset,
            e.meta.source || (e.meta.link.startsWith("https://twitter.com/")
                ? (e.meta.link.match(/https:\/\/twitter.com\/([^/]+)\/(?:.+)/)[1] || "twitter_user")
                : (e.meta.link.match(/https?:\/\/([^/]+)\/\S+/)[1] || e.meta.link)),
            e.meta.link, e.text
        ])
    ]);

}

let lastQueueRefresh = 0;
async function growQueue(asset, symbol) {
    debug("grow queue");

    // only refresh queue every 15mins
    if (Date.now() - lastQueueRefresh < 1000 * 60 * 15) {
        return -1;
    }

    // get feeds of relevant twitter users
    let feed;
    try {
        feed = relevant_twitter_users[asset][""]
            .map(twitter.getUserFeed).reduce((a, v) => a.concat(v), []);
    } catch (e) { console.error(e); }

    try {
        feed = feed.concat((relevant_twitter_users[asset][symbol] || [])
            .map(twitter.getUserFeed).reduce((a, v) => a.concat(v), []));
    } catch (e) { console.error(e); }

    feed = feed.concat(getTopNews()[asset].filter(e => !!e).map(e => ({
        meta: {
            link: e.url,
            date: e.date,
            source: e.source,
        },
        text: e.title,
    })));
    //
    feed = await Promise.all(feed);

    // concat twitter feeds
    feed = feed.reduce((a, v) => a.concat(v), []);

    //
    await addFeedToQueue(asset, symbol, feed);

    return feed;
}

async function pullFromQueue(userId, asset, symbol) {
    // articles they haven't reviewed yet
    let queue = await db.queryProm(`SELECT * FROM articleTrainingQueue
        WHERE symbolType=? AND symbol=? AND articleId
        NOT IN (SELECT articleId FROM articleTrainingResults WHERE userId=?);`,
        [asset, symbol, userId], true);

    // queue is empty
    if (!queue.length) {
        const rv = await growQueue(asset, symbol);
        if (rv == -1)
            return "come back later";
        return await pullFromQueue(userId, asset, symbol);
    }

    queue = queue.slice(0, 10);

    //
    queue = queue.map(q => {

        const domain = q.link.match(/https?:\/\/([^/]+)\/\S+/)[1];
        if (domain)
            q.logo = "https://logo.clearbit.com/" + domain;
        else
            console.log("/robot/articles: couldnt find domain name in: ", q.link);

        return q;

    });

    return queue;
}


async function train(userId, articleId, decision) {
    try {
        await db.queryProm("INSERT INTO articleTrainingResults (articleId, userId, \
        reaction, date) VALUES (?, ?, ?, NOW())", [articleId, userId, decision]);
    } catch (e) {
        debug("train:", e);
        throw e;
    }
}

router.get("/queue/:asset/:symbol", async (req, res) => {
    debug("queue requested");
    pullFromQueue(req.session.userId, req.params.asset, req.params.symbol)
        .then(ret => {
            if (ret == "come back later")
                // http:425 -- too early -- no articles in queue
                res.status(425).send("come back later, waiting for more articles");
            else
                res.json(ret);

        }).catch(e => {
            console.log("/robot/articles/pullFromQueue", e);
            res.sendStatus(500);
        })
});

router.post("/train/:articleId/:decision", async (req, res) => {
    debug("train:", req.params);
    if (!["buy", "sell", "irrelevant"].includes(req.params.decision))
        return res.status(400).send("invalid reaction");

    if (isNaN(req.params.articleId))
        return res.status(400).send("invalid articleId");

    db.queryProm(`INSERT INTO articleTrainingResults (articleId, userId,
        reaction, date) VALUES (?, ?, ?, NOW())`,
        [req.params.articleId, req.session.userId, req.params.decision])

        .then(() => res.send("thanks"))
        .catch(e => {
            debug("train:", e);
            res.sendStatus(500);
        });

});


module.exports = router;
