const bodyParser = require("body-parser");
const express = require("express");
const globals = require("../globals");

const db = require("../db");
db.begin();

const app = express();

app.use(bodyParser.json());

// preprocessor
app.use("/pp", require("./preprocess"));

// timeline/preview system for backtesting
app.use("/timeline", require("./timeline"));

// trigger a strategy early
app.post("/trigger", require("./trigger"));

// operator metadata
app.get("/meta", (req, res) => res.json(require("../cmds/").meta));


// 
const port = process.env.PORT || globals.port;
app.listen(port, () =>
    console.log("API endpoints active on port " + port));
