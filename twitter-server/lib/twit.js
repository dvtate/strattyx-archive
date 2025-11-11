const Twit = require("twit");
const globals = require("./globals");

const twitHomeTimeline = new Twit(globals.twitter_auth_hometimeline);
const twitUserTimeline = new Twit(globals.twitter_auth_usertimeline);

module.exports = { twitHomeTimeline, twitUserTimeline };
