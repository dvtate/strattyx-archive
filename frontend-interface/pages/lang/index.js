const router = require("express").Router();

router.get("/operators/list", require("./operators"));

module.exports = router;
