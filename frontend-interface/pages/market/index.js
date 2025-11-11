const router = require("express").Router();

router.post("/list", require("./list"));
router.post("/rate", require("./rate"));
router.post("/lease", require("./lease"));
router.post("/offer", require("./offer"));
router.post("/withdraw", require("./withdraw"));

module.exports = router
