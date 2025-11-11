const app = require('./app');
const { port, fallbackPort } = require("./globals");
const debug = require('debug')('quote:server');

app.listen(port, () => debug("Server listening on port %d", port))
    .on("error", e => {
        if (e.code === "EADDRINUSE") {
            if (fallbackPort) {
                debug("Port %d is in use, attempting to bind to fallback port %d.", port, fallbackPort);
                app.listen(fallbackPort, () => debug("Server listening on port %d", fallbackPort))
                    .on("error", e2 => {
                        debug(e2);
                        debug("Could not bind to fallback port, aborting.");
                        process.exit(1)
                    })
            } else {
                debug("Port %d is in use and no fallback port configured, aborting.", port);
                process.exit(1)
            }
        } else if (e.code === "EACCES") {
            debug("Access denied attempting to bind to port %d, check if you have cap_net_bind_service=+ep capability.", port);
            debug("You might try running: sudo setcap 'cap_net_bind_service=+ep' %s", process.execPath);
            process.exit(1)
        } else {
            debug(e);
            process.exit(1)
        }
    });
