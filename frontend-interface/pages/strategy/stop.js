const express = require("express");
const router = express.Router();

const db = require("../../db");

router.post("/:strategyId", async (req, res) => {
    const { strategyId } = req.params;
    // authenticate user
    const userId = req.session.userId;

    const getStrategy = await db.queryProm("SELECT 1 FROM strategies WHERE strategyId=? AND userId=?",
        [strategyId, userId], true);
    /* istanbul ignore next */
    if (getStrategy instanceof Error) return res.status(500).send(getStrategy.message);
    if (!getStrategy.length) return res.status(400).send("Strategy not found");

    db.queryProm("UPDATE strategies SET endTs=? WHERE strategyId=? AND userId=?",
            [ Date.now(), strategyId, userId ])
        .then(() => res.send("ok"))
        .catch(/* istanbul ignore next */ e => {
            console.error("stop strategy:", e);
            res.status(400).send("invalid id")
        });
});
module.exports = router;
