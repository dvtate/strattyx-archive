

const db = require("../db");


// add a new extension to database

module.exports = async (req, res) => {
    if (!req.body)
        res.status(400).send("no body");

    res.send("not implemented");
};