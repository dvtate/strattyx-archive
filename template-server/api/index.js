const router = require("express").Router();
const db = require("../shared/db");

// injects the pool to the context
router.use(async (req, res, next) => {
    req.ctx = { pool: db.pool_rr };
    return next();
})

// render a form
router.get("/form/:templateId", require("./form"));
router.use((req, res) => res.sendStatus(404));

module.exports = router;
