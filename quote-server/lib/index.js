// set system to UTC (for dev machines)
process.env.TZ = 'UTC';

// connect to db
const db = require("./db");
db.begin();

// start tracking chron
const track = require("./track/");
track();

require("./server");
