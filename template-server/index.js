process.env.TZ = 'UTC'; // set system to UTC (for dev machines)
const express = require("express");
const fs = require("fs");
const querystring = require("querystring");
const debug = require("debug")("template:main")
const debugStatic = require("debug")("template:static")
const debugApi = require("debug")("template:api")
const globals = require("./shared/globals");
debug("Environment: %s", globals.env);

const app = express();

// we are using CloudFront
app.set('trust proxy', 1);

// Basic CORS
app.use((req, res, next) => {
    const origin = req.header("Origin");
    if (origin) res.set("Access-Control-Allow-Origin", origin);
    if (req.method !== "OPTIONS") return next();
    res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.set("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
    res.sendStatus(204);
});

// Log
app.use((req, res, next) => {
//    if (req.path === "/") return next();
    const bodyString = JSON.stringify(req.body);
    const qs = querystring.stringify(req.query);
    const debugFunc = req.path.startsWith("/api") ? debugApi : debugStatic;
    if (req.method === "GET") {
        debugFunc(`${req.method} ${req.path}${qs ? '?' + qs : ''} (${req.ip}/)`);
    } else {
        debugFunc(`${req.method} ${req.path}${qs ? '?' + qs : ''} body=${bodyString.length > 2 ? bodyString.length.toString() + " bytes" : "∅"} (${req.ip}/)`);
    }
    return next();
});

app.use("/api", require("./api"));

app.use("/", express.static("./web/build", { fallthrough: true }));
app.use("/", (req, res) => res.sendFile("web/build/index.html", { root: fs.realpathSync('.') }));

if (require.main == module) {
    app.listen(globals.port, () => debug("Server listening to port %d", globals.port));
}
