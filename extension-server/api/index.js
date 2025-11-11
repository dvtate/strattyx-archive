const debug = require("debug")("ext:api");

const globals = require("../globals");

const express = require("express");
const app = express();

const bodyParser = require("body-parser");
app.use(bodyParser.json());



const querystring = require("querystring");
app.use((req, res, next) => {
    if (req.path === "/") return next();
    const bodyString = JSON.stringify(req.body);
    const qs = querystring.stringify(req.query);
    debug(`${req.method} ${req.path}${qs ? '?' + qs : ''} body=${bodyString.length > 2 ? bodyString.length.toString() + " bytes" : "∅"} (${req.ip})`);
    next();
});

app.post("/create", require("./create"));


// precache endpoint prepare output based on previous cycle's calls
const cache = require("../operational/cache");
app.post("/precache", async (req, res) => {
    try {
        await cache.preCache();
    } catch (e) {
        console.error("precache error:", e);
    }
    res.send("ok");
});


// invoke extensions
const invoke = require("./invoke");
app.post("/invoke/realtime/:extensionId", invoke.realtime);
app.post("/invoke/timeline/:extensionId", invoke.timeline);

// receive event from extension
app.post("/event/trigger/:extensionId", require("./event"));

const port = process.env.PORT || globals.port;
app.listen(port, () =>
    console.log("API endpoints active on port " + port));


module.exports = app;