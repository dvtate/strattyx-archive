const { deleteUser } = require("./delete");

/**
 * Terminates a user account.
 *
 * @param {Express.Request}  req
 * @param {Express.Response} res
 */
module.exports = async (req, res) => {
    const rows = await deleteUser(req.session.userId);
    /* istanbul ignore next */
    if (rows instanceof Error)
        return res.status(500).send("action failed, please try again");
    res.send("success");
};
