const express = require("express");
const router = express.Router();
const { requireManagerMiddleware } = require("./managerAuth");

const { subscriptions, pendingSubscriptions } = require("./subscriptions");

// routes open to all users
router.post("/subscribe/:code", require("./subscribe"));

// protected routes
router.use(requireManagerMiddleware);
router.get("/pending-subscriptions", pendingSubscriptions);
router.get("/subscriptions", subscriptions);
router.post("/approve/:email", require("./approve"));
router.post("/remove/:email", require("./remove"));
router.get("/token/:email", require("./tokens"));

module.exports = router;