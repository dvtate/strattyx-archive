// this endpoint
const express = require("express");
const router = express.Router();
const db = require("../../db");

router.get("/:strategyId", async (req, res) => {
    // get all strategies belonging to user
    const transactions = await db.queryProm("SELECT * FROM transactions WHERE strategyId=? AND userId=?",
        [ req.params.strategyId, req.session.userId ], true);
    if (transactions instanceof Error) {
        console.error(transactions);
        return res.status(500).send(transactions.message);
    }

    res.json(transactions);
});


module.exports = router;
