const mysql = require("mysql2/promise");
const debug = require("debug")("template:db")
const globals = require("./globals")

const rw_cred = globals.db;
const rr_cred = globals.ro_db;
const sameCredentials = JSON.stringify(rw_cred) === JSON.stringify(rr_cred);

/* istanbul ignore next */
if (sameCredentials || !rr_cred) {
    debug("Connecting to '%s'", rw_cred.host);
} else {
    debug("Connecting to '%s' and '%s'", rw_cred.host, rr_cred.host);
}

module.exports.pool_rw = mysql.createPool({
    host: rw_cred.host,
    user: rw_cred.user,
    password: rw_cred.password,
    database: rw_cred.database,
});

// read replica
module.exports.pool_rr = sameCredentials || !rr_cred
    ? module.exports.pool_rw
    : mysql.createPool({
        host: rr_cred.host,
        user: rr_cred.user,
        password: rr_cred.password,
        database: rr_cred.database,
    });

module.exports.connected = true;

module.exports.close = () => {
    if (module.exports.pool_rw) module.exports.pool_rw.end();
    module.exports.pool_rw = undefined;
    if (module.exports.pool_rr) module.exports.pool_rr.end();
    module.exports.pool_rr = undefined;
}
