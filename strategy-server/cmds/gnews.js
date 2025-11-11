// NOW OFFICALLY DEPRECATED

const gnews = require("../data/gnews");
const util = require("./util");


// google news feeds

module.exports.cmds = {
    "gnews_topic" : async state => {
        const topic = state.stack.pop();
        let feed = await gnews.getTopicFeed(topic);
        // stories from recent 3hrs as gnews is slow to update
        feed = util.feed.filterTime(feed, Date.now() - 3 * 60 * 60 * 1000 );
        state.stack.push(feed);
    },
    "gnews_search" : async state => {
        const q = state.stack.pop();
        let feed = await gnews.getSearchFeed(q);
        // stories from recent 3hrs as gnews is slow to update
        feed = util.feed.filterTime(feed, Date.now() - 3 * 60 * 60 * 1000);
        state.stack.push(feed);
    },
};


// todo: filter gnews results in case the
module.exports.timeline = {
    "gnews_topic" : {
        action: async (args, state, ts) => {
            // TODO: replace this with actual gnews api for more historic articles

            if (args[0].type != "value")
                throw Error("Wrong type passed to _timeline.gnews_topic");

            let options = { goodData: false,  minDate: state.period[0] };
            let ret;
            try {
                const feed = await gnews.getTopicFeed(args[0].value);
                ret = util.feed.toTlValue(feed, options);
            } catch (e) {
                state.warn.push("potentially invalid gnews_topic " + args[0].value);
                ret = { [ ts ] : {
                    type: "value",
                    value: [],
                    ts: ts
                }};
            }

            if (!options.goodData) {
                if (!state.warn)
                    state.warn = [];
                state.warn.push("gnews_topic feed may lack historic data, results likely skewed towards end of period");
            }
            return ret;
        }, in: 1, out: 1, dynamic: true,
        args: [ {
            name: "topic",
            type: "string",
            description: "Topic from news.google.com",
            reccomendations: [ "WORLD", "TECHNOLOGY", "ENTERTAINMENT", "BUSINESS",
                "SPORTS", "SCIENCE", "HEALTH" ],
        } ],
        nl: (args, nl_args) => `Google news topic ${nl_args[0] || args[0]}`,
        template: "Google News topic {{0}}"
    },

    "gnews_search" : {
        action: async (args, state, ts) => {
            // TODO: replace this with actual gnews api for more historic articles

            if (args[0].type != "value")
                throw Error("Wrong type passed to _timeline.gnews_topic");

            let options = { goodData: false,  minDate: state.period[0] };
            let ret;
            try {
                const feed = await gnews.getHistoricSearchFeed(args[0].value);
                ret = util.feed.toTlValue(feed, options);
            } catch (e) {
                state.warn.push("gnews_search failed...");
                ret = { [ts] : {
                    type: "value",
                    value: [],
                    ts: ts
                }};
            }

            if (!options.goodData) {
                if (!state.warn)
                    state.warn = [];
                state.warn.push("gnews_search feed may lack historic data, results likely skewed towards end of period");
            }

            return ret;

            // using gnews api:
            //feeds.reduce((ret, f) => ret.concat(f), []);
        }, in: 1, out: 1,
        args: [ {
            name: "query",
            type: "string",
            description: "search term"
        } ],
        nl: (args, nl_args) => `Google News search for ${nl_args[0] || args[0]}`,
        template: "Google News Search {{0}}"
    }
};


module.exports.meta = {
    "gnews_topic" : {
        in: 1, out: 1, dynamic: true,
        title: "Google News",
        subtitle: "News feed from Google News Topic",
        hidden: true,
        params: {
            "Topic" : {
                type: "string",
                tooltip: "Topic from news.google.com",
                input: {
                    type: "dropdown",
                    options: { 
                        "World" : "WORLD", 
                        "Tech" : "TECHNOLOGY", 
                        "Entertainment" : "ENTERTAINMENT", 
                        "Business" : "BUSINESS",
                        "Sports" : "SPORTS",
                        "Science" : "SCIENCE", 
                        "Health" : "HEALTH"
                    },
                },
            }
        },
        nl: (args, nl_args) => `Google news topic ${nl_args[0] || args[0]} feed`,
        template: "GNews {{Topic}}",
        syntax: "{{Topic}} gnews_topic",
        returns: "feed",
        category: "Feeds",
    }
};