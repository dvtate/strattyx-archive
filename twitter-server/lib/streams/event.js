const debug = require("debug")("twit:stream");
const axios = require("axios");
const { extensions_server_url } = require("../globals");

const alreadyTriggered = new Object(null);
let alreadyTriggeredLength = 0;
const maxSetSize = 10000;
const minSetSize = 1000;

function onNewTweet(tweetIdStr, username) {
    if (alreadyTriggered[tweetIdStr]) return;
    axios.post(`${extensions_server_url}/event/trigger/10`, { username })
        .catch(e => debug("Extension server call error:", e.response ? e.response.data : e.message));
    alreadyTriggered[tweetIdStr] = true;
    alreadyTriggeredLength++;
    if (alreadyTriggeredLength >= maxSetSize) { // free some memory
        Object.keys(alreadyTriggered)
            // comparing strings (not BigInts) since newer tweetIds will have
            // the same length for the next few decades
            .sort()
            .slice(0, -minSetSize) // leave only minSetSize newer tweets
            .forEach(id => delete alreadyTriggered[id]);
        alreadyTriggeredLength = minSetSize;
    }
}

module.exports = { onNewTweet };