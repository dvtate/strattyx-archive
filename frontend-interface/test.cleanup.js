const api = require('supertest')(require("."));
const { begin, close } = require('./db');

const nuclearCleanup = true;

class Cleanup {
    constructor(globalConfig, options) {
        this._globalConfig = globalConfig;
        this._options = options;
    }

    async onRunComplete() {
        if (nuclearCleanup) {
            begin(); // just in case it's already closed by someone else
            await api.delete("/user/test/all");
        }
        return close();
    }
}

module.exports = Cleanup;
