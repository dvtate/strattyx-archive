const router = require("express").Router();

router.post("/:firmId", require("./store"));
router.delete("/:firmId", require("./erase"));
router.get("/enabled", require("./enabled_firms").list);
router.post("/enable/:firmId", require("./enabled_firms").enable);
router.get("/:firmId", require("./accounts").accounts);
router.get("/:firmId/:accountId", require("./balances"));
router.get("/:firmId/:accountId/positions", require("./positions"));
router.get("/:firmId/:accountId/transactions/:transactionId", require("./transactions"));
router.get("/:firmId/:accountId/options", require("./options"));
router.post("/:firmId/:accountId/trade", require("./trade"));

module.exports = router;
