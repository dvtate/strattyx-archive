const mysql = require("mysql");
const debug = require("debug")("quote:db");
const globals = require("./globals");
const connectionCredentials = [ globals.db, globals.ro_db ];

/**
 * Array with 2 items, with the connection pool objects.
 * Position 0 is Read/Write, position 1 is Read/Replica.
 */
let pools;

/**
 * Creates a connection pool.
 *
 * @private
 * @param {{ host: string, user: string, password: string,
 *      database:string }} credentials
 *
 * @return {mysql.Pool}
 */
const createPool = credentials =>
    mysql.createPool({
        connectionLimit: 20,
        host: credentials.host,
        user: credentials.user,
        password: credentials.password,
        database: credentials.database,
    });

/**
 * Initializes all connection pools.
 */
const begin = () => {
    if (!pools) pools = connectionCredentials.map(createPool);
}

/**
 * Returns a promise to a database query. Uses the Read Replica
 * connection if ro is true.
 *
 * @param {string} queryText The SQL query.
 * @param {object[]=} params The values to substitute placeholders with.
 * @param {boolean=} ro      Forces the R/O connection to be used. Defaults to false.
 */
const query = async (queryText, params, ro) =>
    new Promise(resolve => {
        if (!pools) {
            return resolve(new Error("Not connected to databases"));
        }
        try {
            const pool = ro ? pools[1] : pools[0];
            if (!params) params = [];

            pool.query(queryText, params, (error, result) => {
                /* istanbul ignore if */
                if (error) {
                    debug(error);
                    debug("Query: %s", queryText);
                    debug("Params: %o", params);
                    resolve(new Error(error.sqlMessage));
                }
                else resolve(result);
            })
        } catch (error) /* istanbul ignore next */ {
            debug(error)
            resolve(error)
        }
    })

/**
 * Closes all database connection pools.
 */
const close = async () => {
    if (pools) {
        await Promise.all(pools.map(pool => pool.end()));
        pools = undefined;
    }
}

module.exports = { begin, query, close, escape: mysql.escape };
