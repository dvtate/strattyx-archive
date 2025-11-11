// TODO: move to /lang/pp

const request = require("request-promise-native");
const ss = require("../../globals").strategy_server_url;
const express = require("express");
const router = express.Router();

async function proxy(ep, body) {
    if (!body)
        return await request(ss + ep);
    else
        return await request(ss + ep, {
            method: "POST",
            json: body,
            body
        });
}

router.get("/nl", async (req, res) => {
    proxy("/pp/nl?condition=" + req.query.condition)
        .then(r => res.send(r))
        .catch(e => {
            console.error(e);
            res.status(500).send("server error");
        });
});

router.post("/nl", async (req, res) => {
    try {
        res.send(await proxy("/pp/nl", { 
            expression: req.body.condition || req.body.expression }));
    } catch (e) { 
        console.error(e);
        res.status(500).send("server error");
    }
});


router.get("/optimize", async (req, res) => {
    proxy("/pp/optimize?condition=" + req.query.condition)
        .then(r => res.send(r))
        .catch(e => {
            console.error(e);
            res.status(500).send("server error");
        });
});

router.post("/optimize", async (req, res) => {
    try {
        res.send(await proxy("/pp/optimize", { 
            expression: req.body.condition || req.body.expression }));
    } catch (e) { 
        console.error(e);
        res.status(500).send("server error");
    }
});
module.exports = router;