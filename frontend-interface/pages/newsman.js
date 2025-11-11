const express = require("express");
const request = require("request-promise-native");
const globals = require("../globals");

const router = express.Router();

// proxy api request to newsman server
function proxy(ep, res) {
    request(globals.newsman_base_url + ep)
        .then(v => res.send(v))
        .catch(e => {
            console.error(e);
            res.json(e);
        });
}

router.get("/topics", (req, res) => proxy("/topics", res));
router.get("/publishers", (req, res) => proxy("/publishers", res));
router.get("/categories", (req, res) => proxy("/categories", res));

module.exports = router;
