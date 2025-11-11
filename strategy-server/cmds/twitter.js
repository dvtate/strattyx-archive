const twitter = require("../data/twitter.js");
const util = require("./util");
const globals = require("../globals");

module.exports.cmds = {
    "twitter_user" : async state => {
        const user = state.stack.pop();
        state.stack.push(util.feed.filterTime(
            await twitter.getUserFeed(user),
            Date.now() - globals.chron_interval * 2));
    },

    "twitter_search" : async state => {
        const q = state.stack.pop();
        state.stack.push(await twitter.getSearchFeed(q));
    },

    "twitter_search_positivity" : async state => {
        const q = state.stack.pop();
        const p = util.feed.filterTime(
            await twitter.getSearchFeed(q + " :("),
            Date.now() - 1000 * 60 * 60 * 12);
        const n = util.feed.filterTime(
            await twitter.getSearchFeed(q + " :)"),
            Date.now() - 1000 * 60 * 60 * 12);
        state.stack.push((2 * p / n) - 1);
    },
};

module.exports.timeline = {
    "twitter_user" : {
        action: async (args, state, ts) => {
            // will need to use twitter api here since we need historic data
            if (args[0].type != "value")
                throw Error("Wrong type passed to _timeline.twitter_user");

            // 200 posts probably enough data pts
            let ret;
            let options = { goodData: false,  minDate: state.period[0] };
            try {
                const feed = await twitter.getUserFeedHist(args[0].value, 3000);
                ret = util.feed.toTlValue(feed, options);
            } catch (e) {
                console.log("invalid twitter user");
                ret = { [ ts ] : {
                    type: "value",
                    value: [],
                    ts: [ts]
                }};
                state.warn.push(`twitter_user '${args[0].value}' not found`);
            }

            if (!options.goodData)
                state.warn.push("twitter_user feed may lack historic data, results likely skewed towards end of period");

            return ret;
        }, in: 1, out: 1, dynamic: true,
        
        returns: {
            type: "feed,array,object",
        },
        args: [
            {
                name: "Twitter Username",
                type: "string",
                description: "Username of the twitter user you want to follow",
            },
        ],
        nl: (args, nl_args) => `@${nl_args[0] || args[0]}'s Twitter feed`,
        template: `twitter @{{0}}`,
    },

    "twitter_search" : {
        action: async (args, state, ts) => {

            //state.warn.push("twitter_search does not currently pull historical data (will be fixed soon)");
            // will need to use twitter api here since we need historic data
            // might be able to use multiple calls to search rss feed using `before:` and `since:` specifiers

            if (args[0].type != "value")
                throw Error("Wrong type passed to _timeline.twitter_user");

            let ret;
            let options;
            try {
                const feed = await twitter.getSearchFeedHist(args[0].value, 3000);
                options = { goodData: false,  minDate: state.period[0] };
                ret = util.feed.toTlValue(feed, options);
            } catch (e) {
                console.log("search failed", e);
                ret = { [ ts ] : {
                    type: "value",
                    value: [ ],
                    ts: [ ts ]
                }};
                state.warn.push(`twitter_search for '${args[0].value}' failed`);
            }

            if (!options.goodData)
                state.warn.push("twitter_user feed may lack historic data, results likely skewed towards end of period");

            return ret;
        }, in: 1, out: 1, dynamic: true,
        args: [
            {
                name: "Query",
                type: "string",
                description: "Search term"
            },
        ],
        nl: (args, nl_args) => `${args[0] || nl_args[0]} on twitter`,
        template: "twitter search {{0}}"
    },

    "twitter_search_positivity" : {
        action: async (args, state, ts) => {
            state.warn("twitter_search_positivity doesn't have historic data for specified term");
            return { [ts] : {
                type: "value",
                value: 0,
                ts: ts,
            }};
        }
    }
};


module.exports.meta = {
    "twitter_user" : {
        in: 1, out: 1, dynamic: true,
        title: "Twitter User",
        subtitle: "Get the live feed of a twitter user", 
        params: {
            "User" : {
                tooltip: "Username for Twitter user to track (ie - POTUS)",
                type: "string",
                input: {
                    type: "text",
                    constraints: [
                        "no spaces",
                        "not empty",
                        "twitter user"
                    ],
                },
            },
        },
        template: "Twitter @{{User}}",
        syntax: "[{{User}}] 10 ext",
        category: "Feeds",
        returns: "feed",
    },  
};