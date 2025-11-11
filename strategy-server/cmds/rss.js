
/* command from chron/cmds/rss.js

argument 0:
    url: what url should we use
argument 1:
    key: what rss element keys to get text from

    command takes
*/

const rss = require("../data/rss");
const util = require("./util");
const globals = require("../globals");

// note: rss doesn't offer tracking



module.exports.cmds = {
    "rss" : async (state) => {
        const key = state.stack.pop(),
              url = state.stack.pop();
        let feed = await rss.getFeed(url, key);
        feed = util.feed.filterTime(feed, Date.now() - globals.chron_interval * 2);
        state.stack.push(feed);
    },
};

module.exports.timeline = {
    "rss" : {
        action: async (args, state, ts) => {
            if (args[0].type != "value" || args[1].type != "value")
                throw Error("Wrong type passed to _timeline.rss");

            let options = { goodData: false,  minDate: state.period[0] };
            let ret;
            try {
                const feed = await rss.getFeed(args[1].value, args[0].value, { keepOld: true });
                ret = util.feed.toTlValue(feed, options);
            } catch (e) {
                state.warn.push(`could not find rss feed ${args[1]}`);
                ret = { [ts]: {
                    type: "value",
                    value: [],
                    ts: ts
                }};
            }

            if (!options.goodData) {
                if (!state.warn)
                    state.warn = [];
                state.warn.push("RSS feed may lack historic data, results likely skewed towards end of period");
            }

            return ret;
        },
        in : 2, out: 1, dynamic: true,
        args: [
            {
                name: "Field",
                type: "string",
                description: "RSS field to be used for matching and other things"
            },
            {
                name: "Feed URL",
                type: "string",
                description: "URL source of the RSS feed",
            },
        ],
        nl: (args, nl_args) => `rss feed ${nl_args[1] || args[1]}`,
        template: "rss feed {{1}} field {{0}}"
    },
};



module.exports.meta = {
    "rss" : {
        in: 2, out: 1, dynamic: true,
        title: "RSS",
        subtitle: "Get feed from an RSS source",
        params: {
            "Feed" : {
                tooltip: "URL for RSS feed",
                type: "string",
                input: {
                    type: "text",
                    constriants: [ "url", ]
                },
            },
            "Field" : {
                tooltip: "What field do you want to pull (ie- title)",
                type: "string",
                input: {
                    type: "text",
                    constriants: [ "no spaces" ],
                }
            }
        },
        template: "RSS {{Feed}} : {{Field}}",
        syntax: "{{Feed}} {{Field}} rss",
        category: "Feeds",
        returns: "feed",
    }
};
