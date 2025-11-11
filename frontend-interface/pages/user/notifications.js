const db = require("../../db");

/*

CREATE TABLE notifications (
    userId BIGINT UNSIGNED NOT NULL REFERENCES users,
    timeOfDay DATETIME(4) NOT NULL,
    title TINYTEXT NOT NULL,
    message TEXT NOT NULL,
);

*/

const list = async (userId) => {
    return await db.queryProm("SELECT timeOfDay, title, message FROM notifications WHERE userId=? ORDER BY timeOfDay DESC LIMIT 20;",
        [ userId ], true);
};

const add = async (userId, title, message) => {
    return await db.queryProm("INSERT INTO notifications (userId, timeOfDay, title, message) VALUES (?, NOW(), ?, ?);",
        [ userId, title, message ], false);
};

const listEp = async (req, res) => {
    const ret = await list(req.session.userId);
    res.json(ret);
};

const addEp = async (req, res) => {
    const { title, message } = req.params;
    if (!title || !message)
        return res.status(400).send("missing title or message");

    await add(req.session.userId, title, message);

    res.send("ok");
};


module.exports = {
    eps: {
        list: listEp,
        add: addEp,
    },
    list, add,
};
