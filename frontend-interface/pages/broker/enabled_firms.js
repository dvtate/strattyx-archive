const db = require("../../db");
const debug = require("debug")("frontend:broker:enabled");

// TODO: add expiration date

/*
CREATE TABLE enabledBrokers (
    firm VARCHAR(35) NOT NULL,
    userId BIGINT NOT NULL REFERENCES users,
    endDate DATE,
    UNIQUE(firm, userId)
);
*/

module.exports.enabledFirmsForUser = async userId => {
    const ret = await db.queryProm("SELECT firm FROM enabledBrokers WHERE userId=?;", [userId], true);
    if (ret instanceof Error)
        return { errorMessage: ret.message };

    return ret.map(f => f.firm).concat(["paper", "cryptosim"]);
}

//
module.exports.list = async (req, res) => {
    const ret = await module.exports.enabledFirmsForUser(req.session.userId);
    if (ret instanceof Error) {
        debug(ret);
        res.status(500).send({ errorMessage: ret.message });
    } else {
        res.json(ret);
    }
};

module.exports.enable = async (req, res) => {
    if (!req.params.firmId)
        return res.status(400).send("missing firm");

    const rs = await db.queryProm("INSERT IGNORE INTO enabledBrokers (userId, firm) VALUES (?, ?);",
        [req.session.userId, req.params.firmId]);
    if (rs instanceof Error) return res.send({ errorMessage: rs.message });

    res.send("enabled");
};
