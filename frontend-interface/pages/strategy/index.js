const express = require("express");
const router = express.Router();

const { requireAuthMiddleware } = require("../../auth");

// approve trades and stuff
router.use("/manual", require("./manual"));


// protected endpoints
router.use(requireAuthMiddleware);
router.post("/create", require("./create"));
router.use("/stop", require("./stop"));
router.use("/transactions", require("./transactions"));
router.use("/list", require("./list"));
router.post("/update/:id", require("./update"));
router.post("/sell/:strategyId", require("./sell"));

// interacting with strategy server
router.use("/preview", require("./preview"));
// proxy to strategy server
router.use("/preprocess", require("./preprocess"));

router.get("/:id", require("./get"));
module.exports = router;