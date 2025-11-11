const router = require("express").Router();
const { requireAuthMiddleware } = require("../../auth");

const update = require("./update");
const signout = require("./signout");
const validate = require("./validate");
const password = require("./password");
const accounts = require("./accounts");
const brokers = require("./brokers");
const { welcome } = require("./welcome");
const { notify } = require("./notify");
const stopEmails = require("./stop_emails");
const terminateAccount = require("./terminateAccount");
const terminateAccountTest = require("./terminateTestUsers");
const device = require("./device");
const notifs = require("./notifications");

// unprotected endpoits
router.get("/validate", validate);
router.post("/password/change", password.change);
router.post("/password/:email/change", password.change);
router.get("/password/:email/reset", password.reset);
router.get("/password/:email/check", password.check);
router.get("/stop-emails", stopEmails);
router.delete("/test/:userId", terminateAccountTest);
router.delete("/test", terminateAccountTest);
router.post("/notify", notify);
router.post("/welcome", welcome);

// protected endpoints
router.use(requireAuthMiddleware);
router.put("/", update);
router.delete("/", terminateAccount);
router.post("/signout", signout);
router.get("/accounts/:firm", accounts);
router.get("/accounts", accounts);
router.get("/brokers", brokers);
router.post("/device", device);
router.get("/notifications/list", notifs.eps.list);
router.post("/notifications/list", notifs.eps.add);

module.exports = router;
