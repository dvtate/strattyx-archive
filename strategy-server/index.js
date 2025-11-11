



// start api server daemon
if (!process.argv.includes("--no-api"))
    require("./api/server");

// start chron
if (!process.argv.includes("--no-chron")) {
    require("./db").begin()
        .then(dbs => {
            console.log("using", dbs.length, "databases.\nStarting chron");
            setTimeout(require("./chron/chron"), 2000);
        }).catch(console.error);
}
