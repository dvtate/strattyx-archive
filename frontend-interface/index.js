process.env.TZ = 'UTC'; // set system to UTC (for dev machines)

const fs = require("fs");
const express = require("express");
const rateLimit = require("express-slow-down");
const app = express();
const db = require("./db");
const { port, env } = require("./globals")
const debug = require("debug")("frontend:server")
const querystring = require("querystring");
const { requireAuthMiddleware } = require("./auth");
debug("Environment: %s", env);

// we are using CloudFront
app.set('trust proxy', 1);

// middlewares

// basic CORS for our password/oauth web app
app.use((req, res, next) => {
    const origin = req.header("Origin");
    if (origin) res.set("Access-Control-Allow-Origin", origin);
    if (req.method !== "OPTIONS") return next();
    res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.set("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
    res.sendStatus(204);
});

// rate limit for GET/POST/PUT/etc.
app.use(rateLimit({
    windowMs: 10 * 60 * 1000, //     10 minutes
    delayAfter: 100, // limit each IP to 100 requests per windowMs
    delayMs: 500, // request 101 takes 500ms, 102 takes 1s, 103 takes 1.5s etc.
}));

const bodyParser = require("body-parser");
app.use(bodyParser.json());
app.use((req, res, next) => {
    if (req.path === "/") return next();
    const bodyString = JSON.stringify(req.body);
    const qs = querystring.stringify(req.query);
    const token = req.get("Authorization");
    const user = token && token.length === 64 + 7 ? token.substr(7, 5) + '…' : 'unauth';
    debug(`${req.method} ${req.path}${qs ? '?' + qs : ''} body=${bodyString.length > 2 ? bodyString.length.toString() + " bytes" : "∅"} (${req.ip}/${user})`);
    next();
});

// endpoints

// user management
app.use("/signup", require("./pages/user/signup"));
app.use("/signin", require("./pages/user/signin"));
app.use("/user", require("./pages/user/"));

// interacting with strategy db
app.use("/strategy", require("./pages/strategy"));

// proxy newsman endpoints
app.use("/newsman", requireAuthMiddleware, require("./pages/newsman"));

// interacting with broker service
app.use("/broker/oauth/:firmId", require("./pages/broker/oauth"));
app.use("/broker", requireAuthMiddleware, require("./pages/broker/"));

// mobile interface helpers
app.use("/symbol", require("./pages/symbol"));
app.use("/symbols", require("./pages/symbol"));
app.use("/rule", requireAuthMiddleware, require("./pages/rule"));

// ai training endpoint
app.use("/robot/articles", requireAuthMiddleware, require("./pages/robot/articles"));

// marketplace
app.use("/market", requireAuthMiddleware, require("./pages/market/"));

// describe entity with given id
app.use("/describe", require("./pages/describe"));

// template system
app.use("/form", require("./pages/template"));

// manager endpoints
app.use("/manager", requireAuthMiddleware, require("./pages/manager"));

// admin dashboard endpoints
app.use("/admin", requireAuthMiddleware, require("./pages/admin"));

// static server (password reset workflow, auth workflow, template rendering)
app.use("/static", express.static("./static/build", { fallthrough: true }));
app.use("/static", (req, res) => res.sendFile("static/build/index.html", { root: fs.realpathSync('.') }));

// static server (admin dashboard)
app.use("/dashboard", express.static("./dashboard/build", { fallthrough: true }));
app.use("/dashboard", (req, res) => res.sendFile("dashboard/build/index.html", { root: fs.realpathSync('.') }));

// devops integration
app.use("/devops", require("./pages/devops"));

app.use("/lang", require("./pages/lang"));

// just in case someone tries it in the browser...
app.get("/", (req, res) => res.redirect("https://www.strattyx.com"));

app.get("/loaderio-bc4faa73af567569c8dc5353987ef8c2.txt",
    (req, res) => res.send("loaderio-bc4faa73af567569c8dc5353987ef8c2"));

// fallback to 404 error
app.use("/", (req, res) => {
    debug("Endpoint not configured: %s %s", req.method, req.path);
    res.sendStatus(404);
});

db.begin();
if (require.main == module) {
    app.listen(port, () => debug("Server listening to port %d", port));
}

module.exports = app;
