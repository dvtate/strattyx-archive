const express = require("express");
const router = express.Router();
const { requireAdminMiddleware } = require("./adminAuth");

router.use(requireAdminMiddleware);
router.get("/activity", require("./activity"));
router.get("/users", require("./users"));
router.get("/users/:email", require("./user"));
router.get("/gains", require("./gains"));
router.get("/positions/:brokerId", require("./positions"));
router.get("/strategies/:strategyId", require("./strategies"));

module.exports = router;
