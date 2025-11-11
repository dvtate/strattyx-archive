const db = require("../../db");
const debug = require("debug")("frontend:rules:twitter")

// 
let userTrackerCache = [];
let cacheTs = 0;

async function getTrackedUsers() {
    let trackers;
    try {
        trackers = await db.queryProm("SELECT username FROM twitterUserTrackers;", [], true);
    } catch (e) {
        debug("failed to get user trackers from db", e);
        return;
    }

    userTrackerCache = trackers.map(t => t.username);
    cacheTs = Date.now();   
}

// give 5seconds after start before cacheing
setTimeout(getTrackedUsers, 5000);

// update cache every 2hrs
setInterval(getTrackedUsers, 1000 * 60 * 60 * 2);



module.exports.search = async (req, res) => {
    const query = req.query.q;
    if (!query)
        res.status(400).send("missing search term (q)");
    
    const users = userTrackerCache.filter(u => 
        u.startsWith(query) || u.includes(query));
    
    res.json(users);
};