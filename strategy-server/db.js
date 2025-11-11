const mysql = require("mysql");

const cred = require("./globals").db;
const rr_cred = require("./globals").ro_db;

const db = mysql.createConnection({
    host: cred.host,
    user: cred.user,
    password: cred.password,
});

// read replica
const rr = mysql.createConnection({
    host: rr_cred.host,
    user: rr_cred.user,
    password: rr_cred.password,
});

async function startDb(db){
    return new Promise((resolve, reject) =>
        db.connect(error => {
            if (error) {
                module.exports.db = undefined;
                return reject(error);
            }

            console.log("db connected");

            db.query("USE " + cred.database, err => {
                if (err) {
                    console.error("Couldn't use db is name correct?", err);
                    return reject(err);
                }
                module.exports.connected = true;
                resolve(db);
            });
        }));
}

module.exports.begin = () => Promise.all([ startDb(db), startDb(rr) ]);

module.exports.queryProm = async (query, params, ro) => {
    let d = ro ? rr : db;
    if (!params)
        params = [];

    return new Promise((resolve, reject) =>
        d.query(query, params, (error, result, fields) => {
            if (error)
                reject(error);
            else
                resolve(result, fields);
        }));
}
module.exports.db = db;
module.exports.rr = rr;
