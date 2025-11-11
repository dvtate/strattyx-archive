const mysql = require("mysql");
const db = require("../../db");

/**
 * Handles **POST** `/market/list`. Lists strategies offered in the market.
 *
 * @param {Express.Request}  req
 *      req.body.filter:    Array<{field: string, op: string, value:any}> filters
 *      req.body.sort:      Field to sort by
 *      req.body.direction: "ASC" | "DESC"
 * @param {Express.Response} res
 */
module.exports = async (req, res) => {
    let { filter, sort, direction } = req.body;
    const userId = req.session.userId;

    if (filter && !(filter instanceof Array)) {
        return res.status(400).send("If specified, filter must be an array of objects")
    }

    // sanitizing input that will be injected directly into sql query:
    // WHERE clause and ORDER BY clause
    const validFields = {
        strategyId: true,
        description: true,
        numReview: true,
        avgReview: true,
        totalUsers: true,
        leasePrice: true,
        averageReturn: true,
        sharedDate: true,
    };
    const validOps = {
        '=': true,
        '>': true,
        '<': true,
        '>=': true,
        '<=': true,
        'LIKE': true,
    }
    if (!direction) direction = "DESC";
    if (direction !== "DESC" && direction !== "ASC") {
        return res.status(400).send(`Invalid sort order: ${direction}. Valid directions are ASC, DESC`)
    }
    if (!sort) {
        sort = "sharedDate"
    } else if (!validFields[sort]) {
        return res.status(400).send(`Invalid sort field: ${sort}. Valid fields are ${Object.keys(validFields).join(', ')}`)
    }
    const filtersClean = filter ? filter.filter(f => validFields[f.field] && validOps[f.op]) : []
    if (filter && filter.length !== filtersClean.length) {
        return res.status(400).send(`Incorrect filters object. A filter must have { field: string, op: string, value: string|number }. Valid fields are ${Object.keys(validFields).join(', ')} and valid operations are ${Object.keys(validOps).join(', ')}.`)
    }

    // Assembling the WHERE clause with the filters received, if any
    let where = "";
    if (filtersClean.length) {
        where = "WHERE " +
            filtersClean.map(f => {
                const { field, op, value } = f;
                const like = (op === "LIKE" ? '%' : '');
                const valueClean = mysql.escape(like + value + like);
                return `${field} ${op} ${valueClean}`
            }).join(" AND ")
    }

    const getStrategies = await db.queryProm(`SELECT
        strategyId, description, numReviews, avgReview, totalUsers, leasePrice, averageReturn, sharedDate
        FROM marketStrategies
        ${where}
        ORDER BY ${sort} ${direction}
        LIMIT 200`, [userId], true);
    /* istanbul ignore next */
    if (getStrategies instanceof Error) return res.status(500).send({ message: getStrategies.message });

    res.send(getStrategies);
}
