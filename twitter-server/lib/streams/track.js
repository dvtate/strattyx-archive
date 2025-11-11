const debug = require("debug")("twit:stream");
const { twitHomeTimeline } = require("../twit");
const { unfriend } = require("../endpoints/unfriend");
const db = require("../db");
const fs = require('fs');
const { onNewTweet } = require("./event");

const DEBUG_SAVE_JSON = false;
const insertQuery = `REPLACE INTO twitterFeed (tweetId, username, postBody, ts) VALUES (?, ?, ?, ?)`;

let stream;
let filterCount = 0;
let interestedIn;
let messageCount = 0;
let firstRunHandle;

async function startReceivingStream() {
    const getUsers = await db.queryProm("SELECT CAST(userId as char) userId FROM twitterUserTrackers");
    if (getUsers instanceof Error) throw getUsers;
    filterCount = getUsers.length;
    if (!filterCount) { // nothing to do... we have to wait a bit and try later
        debug("No user to monitor in stream, sleeping thread before checking again.")
        firstRunHandle = setTimeout(startReceivingStream, 1000 * 60 * 60);
        return;
    }

    const follow = getUsers.map(row => row.userId);
    interestedIn = new Set(follow);

    stream = twitHomeTimeline.stream(
        'statuses/filter',
        { follow }
    );
    stream.on('connected', convertFollowToStream);
    stream.on('disconnect', () => debug("(%d) Notice: Twitter stream disconnected...", messageCount));
    stream.on('tweet', function (tweet) {
        messageCount++;
        if (!interestedIn.has(tweet.user.id_str)) return;
        const text = tweet.extended_tweet ? tweet.extended_tweet.text || tweet.text || '' : tweet.text || '';
        debug("(%d) @%s: %s", messageCount, tweet.user.screen_name, text);
        db.queryProm(insertQuery, [
            tweet.id_str,
            tweet.user.screen_name,
            text,
            tweet.timestamp_ms
        ]).catch(() => debug("Tweet not inserted: %s", tweet.id_str));
        onNewTweet(tweet.id_str, tweet.user.screen_name);
        if (DEBUG_SAVE_JSON) fs.writeFileSync(`log/stream.${Date.now()}.json`, JSON.stringify(tweet, null, 2));
    });
    return stream;
}

async function convertFollowToStream() {
    debug("(%d) Stream connected, %d filters active", messageCount, filterCount);
    const getUsers = await db.queryProm("SELECT username FROM twitterUserTrackers WHERE followType='follow'");
    if (getUsers instanceof Error) throw getUsers;
    if (getUsers.length) {
        debug("Total of %d users converted to stream", getUsers.length);
        await db.queryProm("UPDATE twitterUserTrackers SET followType='stream' WHERE followType='follow'");
        await unfriend(getUsers.map(u => u.username));
    }
}

async function restart() {
    debug("(%d) Restarting stream connection", messageCount);
    if (firstRunHandle) {
        debug("(%d) Actually we are starting stream for the first time", messageCount);
        clearTimeout(firstRunHandle);
        firstRunHandle = undefined;
        startReceivingStream();
        return
    }
    await stream.stop();
    startReceivingStream();
}

module.exports = { startReceivingStream, restart };



/*

tweet {
  created_at: 'Sat Sep 21 20:24:27 +0000 2019',
  id: 1175506094795477000,
  id_str: '1175506094795476994',
  text: 'test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5… https://t.co/sTsgdhpTvK',
  source: '<a href="https://mobile.twitter.com" rel="nofollow">Twitter Web App</a>',
  truncated: true,
  in_reply_to_status_id: 1175492299079540700,
  in_reply_to_status_id_str: '1175492299079540737',
  in_reply_to_user_id: 1036504280545599500,
  in_reply_to_user_id_str: '1036504280545599488',
  in_reply_to_screen_name: 'dvtate0',
  user: {
    id: 1036504280545599500,
    id_str: '1036504280545599488',
    name: 'dvtate',
    screen_name: 'dvtate0',
    location: 'Chicago, IL',
    url: 'http://me.dvtate.com',
    description: 'https://gitlab.com/dvtate\n' +
      'https://github.com/dvtate https://t.me/dvtate https://google.com/+tatetesta',
    translator_type: 'none',
    protected: false,
    verified: false,
    followers_count: 24,
    friends_count: 69,
    listed_count: 0,
    favourites_count: 1132,
    statuses_count: 228,
    created_at: 'Mon Sep 03 06:40:52 +0000 2018',
    utc_offset: null,
    time_zone: null,
    geo_enabled: true,
    lang: null,
    contributors_enabled: false,
    is_translator: false,
    profile_background_color: '000000',
    profile_background_image_url: 'http://abs.twimg.com/images/themes/theme1/bg.png',
    profile_background_image_url_https: 'https://abs.twimg.com/images/themes/theme1/bg.png',
    profile_background_tile: false,
    profile_link_color: '213122',
    profile_sidebar_border_color: '000000',
    profile_sidebar_fill_color: '000000',
    profile_text_color: '000000',
    profile_use_background_image: false,
    profile_image_url: 'http://pbs.twimg.com/profile_images/1158081069662556160/zgcwF8OC_normal.jpg',
    profile_image_url_https: 'https://pbs.twimg.com/profile_images/1158081069662556160/zgcwF8OC_normal.jpg',
    profile_banner_url: 'https://pbs.twimg.com/profile_banners/1036504280545599488/1536037456',
    default_profile: false,
    default_profile_image: false,
    following: null,
    follow_request_sent: null,
    notifications: null
  },
  geo: null,
  coordinates: null,
  place: null,
  contributors: null,
  is_quote_status: false,
  extended_tweet: {
    full_text: 'test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test 1 2 3 4 5 6 7 8 9 0 test.',
    display_text_range: [ 0, 280 ],
    entities: { hashtags: [], urls: [], user_mentions: [], symbols: [] }
  },
  quote_count: 0,
  reply_count: 0,
  retweet_count: 0,
  favorite_count: 0,
  entities: { hashtags: [], urls: [ [Object] ], user_mentions: [], symbols: [] },
  favorited: false,
  retweeted: false,
  filter_level: 'low',
  lang: 'et',
  timestamp_ms: '1569097467503'
}


*/