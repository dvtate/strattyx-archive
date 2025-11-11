const debug = require("debug")("twit:server");
const express = require("express");
const bodyParser = require("body-parser");

const db = require("./db");
const globals = require("./globals");
const { startReceivingTimelineUpdates } = require("./streams/live_following_timeline");
const { startReceivingStream } = require("./streams/track");

const { unfriend } = require('./endpoints/unfriend');
const getUserFeed = require("./endpoints/user_feed");

const app = express();

app.use(bodyParser.json());

/*
**POST** `{3rd party URI}/invoke/realtime`

**POST** `{3rd party URI}/invoke/timeline`:
*/


app.post("/invoke/realtime", async (req, res) => {
    const { arguments: bodyArguments} = req.body;
    if (!bodyArguments)
        return res.status(400).send("missing arguments");
    const { username, lookback } = bodyArguments;

    if (!username)
        return res.status(400).send("missing username");

    try {
        res.json({
            return : await getUserFeed(username, lookback || 1000 * 60 * 4)
        });
    } catch (e) {
        debug("/invoke/realtime:", e);
        res.status(500).send(e.message);
    }
});

app.post("/unfriend", async (req,res) => {
    const { username } = req.body;
    if (!username) return res.status(400).send("missing username");
    try {
        res.send(await unfriend(username));
    } catch (e) {
        debug("unfriend:", e);
        res.status(500).send(e.message);
    }
});


app.post("/invoke/timeline", async (req, res) => {
    if (!req.body)
        return res.status(400).send("missing body");
    
    let { arguments: args, period, ts } = req.body;
    if (!args)
        return res.status(400).send("missing arguments");
    if (!args.username)
        return res.status(400).send("missing username");
    if (!period)
        return res.status(400).send("missing period");
    
    const lookback = args.lookback || 1000 * 60 * 2;
    period = period.map(Date.parse);

    try {
        // take only relevant posts
        let feed = await getUserFeed(args.username, period[1] - period[0]);
        feed = feed.filter(post =>
            post.meta.date > period[0] && post.meta.date < period[1]);

        const timeline = {};
        timeline[args.lookback ? "default" : "start"] = { "value" : [] };
        const twoMins = 2 * 60 * 1000;
        
        let lastWasEmpty = true;
        // simulate 2min chron w/ lookback
        for (let offset = 0; offset < period[1] - period[0]; offset += twoMins) {
            const ts = period[0] + offset;

            // posts from interval
            const posts = feed.filter(post => 
                post.meta.date > ts - lookback && post.meta.date < ts);

            // 
            if (posts && posts.length) {
                lastWasEmpty = false;
                timeline[new Date(ts)] = { value: posts };
            } else if (!lastWasEmpty) {
                lastWasEmpty = true;
                timeline[new Date(ts)] = { value: [] };
            }
        }

        res.json({
            timeline,
            warns: [], resolutions: [],
        });

    } catch (e) {
        debug(e);
        res.status(500).send(e);
    }
});


db.begin();

const port = process.env.PORT || globals.port;
if (require.main == module) {
    app.listen(port, () => debug("Endpoints active on port " + port));
    startReceivingTimelineUpdates();
    startReceivingStream();
}
