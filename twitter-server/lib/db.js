const mysql = require("mysql");
const debug = require("debug")("frontend:db")
const globals = require("./globals")

const rw_cred = globals.db;
const rr_cred = globals.ro_db;
const sameCredentials = JSON.stringify(rw_cred) === JSON.stringify(rr_cred);
let pool_rw, pool_rr;

module.exports.begin = () => {
    /* istanbul ignore next */
    if (sameCredentials || !rr_cred) {
        debug("Connecting to '%s'", rw_cred.host);
    } else {
        debug("Connecting to '%s' and '%s'", rw_cred.host, rr_cred.host);
    }
    if (!module.exports.connected) {
        pool_rw = mysql.createPool({
            host: rw_cred.host,
            user: rw_cred.user,
            password: rw_cred.password,
            database: rw_cred.database,
        });

        // read replica
        pool_rr = sameCredentials || !rr_cred
            ? pool_rw
            : mysql.createPool({
                host: rr_cred.host,
                user: rr_cred.user,
                password: rr_cred.password,
                database: rr_cred.database,
            });

        module.exports.connected = true;
    }
}

module.exports.getConnection = async () => {
    return new Promise((resolve, reject) => {
        pool_rw.getConnection((err, conn) => {
            if (err) return reject(err.message);
            return resolve(conn);
        })
    })
}

module.exports.queryProm = async (query, params, ro) => {
    let d = ro ? pool_rr : pool_rw;
    if (!params) params = [];

    return new Promise(resolve => {
        try {
            d.query(query, params, (error, result) => {
                if (error) {
                    debug(error);
                    debug("Query: %s", query);
                    debug("Params: %o", params);
                    resolve(new Error(error.sqlMessage));
                }
                else
                    resolve(result);
            })
        } catch (error) /* istanbul ignore next */ {
            resolve(error)
        }
    })
}

module.exports.close = () => {
    return new Promise(resolve =>
        pool_rw.end(() =>
            pool_rr.end(() => {
                module.exports.connected = false;
                resolve();
            }))
    )
}

module.exports.arrayToSqlValues = data =>
    data.map(tweet => '(' + tweet.map(mysql.escape).join(',') + ')'
    ).join(',')

module.exports.db = pool_rw;
module.exports.rr = pool_rr;
