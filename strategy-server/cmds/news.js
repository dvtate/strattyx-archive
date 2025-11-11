// This news command uses our in-house news api server

const util = require("./util");
const { query, fetchNews } = require("../data/news");
/*

command takes an object as arguments
{
    topics: "business,world",
    categories: "american,tv",
    title_mentions:
}

*/

module.exports.cmds = {

    "news" : async state => {
        const args = state.stack.pop();
        try {
            const feed = await query(args);
            // filter time to fit period
            // 5min newsman interval + 2mins strategy interval + 20sec processsing time - now
            //const ret = util.feed.filterTime(feed, Date.now() - 1000 * 60 * 7 - 20);
            state.stack.push(feed);
        } catch (e) {
            console.error(e);
            state.stack.push([]);
        }
    },

    // now "3days" date - now {} news_hist ====== news for past 3 days
    "news_hist" : async state => {
        const args = state.stack.pop();
        args.end = state.stack.pop();
        args.start = state.stack.pop();

        const ret = await query(args);
        state.stack.push(ret);
    }
};


module.exports.timeline = {
    "news" : {
        action: async (args, state, ts) => {
            if (args[0].type != "value")
                throw "timeline.news expected a value, received " + args[0].type;

            let options = { goodData: true };

            // add start and end date to query
            let argObj = args[0].value;
            if (!argObj.start)
                argObj.start = state.period[0];
            if (!argObj.end)
                argObj.end = state.period[1];

            let feed = await fetchNews(argObj);
            try {
                return util.feed.toTlValue(feed, options);
            } catch (e) {
                console.error(e);
                state.warn.push("unable to read news (maybe bad source)");
                return { [ts] : {
                    type: "value",
                    value: [],
                    ts: ts
                }};
            }
        },
        in: 1, out: 1, dynamic: true,
        args: [
            {
                name: "args",
                type: "object",
                object: {
                    mentions_title: {
                        type: "array,object,string",
                        name: "title mentions filter",
                        description: "terms separated by commas use OR, and different elements in list use AND",
                    },
                    mentions_keywords: {
                        type: "array,object,string",
                        name: "keywords mentions filter",
                        description: "terms separated by commas use OR, and different elements in list use AND",
                    },
                    mentions_summary: {
                        type: "array,object,string",
                        name: "summary mentions filter",
                        description: "terms separated by commas use OR, and different elements in list use AND",
                    },
                    mentions_text: {
                        type: "array,object,string",
                        name: "text mentions filter",
                        description: "terms separated by commas use OR, and different elements in list use AND",
                    },

                    match_title: {
                        type: "array,object,string",
                        name: "title matches filter",
                        description: "terms separated by commas use OR, and different elements in list use AND",
                    },
                    publishers: {
                        type: "string,array,object",
                        name: "publishers filter",
                        description: "only include articles from specified publishers",
                        reccomendations: ["nytimes", "wsj", "cnn", "fox", "bbc", "rt", "time", ],
                    },
                    topics: {
                        type: "array,object,string",
                        name: "topics filter",
                        description: "only include articles from topic feeds",
                        reccomendations: ["business","economy","energy","asia","tech","us","politics","china"],
                    },
                    categories: {
                        type: "array,object,string",
                        name: "categories filter (source type)",
                        description: "only include articles from given source type",
                        reccomendations: [ "leftwing", "rightwing", "tv", "western", "web", "staterun",],
                    },
                }
            }
        ],

        nl: (args, nl_args) => {
            let ret = "there's a news article ";
            if (nl_args[0].publisher)
                ret += "from publisher " + nl_args[0].publisher + ' ';
            if (nl_args[0].topic)
                ret += "in topic" + (nl_args[0].topic.join ?
                    ('s ' + nl_args[0].topic.join(', ')) : (' ' + nl_args[0].topic)) + ' ';
            if (nl_args[0].category)
                ret += "from source category" + (nl_args[0].category.join ?
                    ('s ' + nl_args[0].category.join(', ')) : (' ' + nl_args[0].category)) + ' ';
            if (nl_args[0].mentions_title)
                ret += "and its title mentions " + JSON.stringify(nl_args[0].mentions_title) + ' ';
            if (nl_args[0].mentions_text)
                ret += "and its text mentions " + JSON.stringify(nl_args[0].mentions_text) + ' ';
            if (nl_args[0].mentions_keywords)
                ret += "and its keywords mention " + JSON.stringify(nl_args[0].mentions_keywords) + ' ';

            // remove ', '
            return ret.slice(0, ret.length - 1);
        },
        template: "news",
    },

    "news_hist" : {
        action: async (args, state, ts) => {
            state.warn("news_hist is unimplemented");
            return { [ts] : {
                type: "value",
                value: [],
                ts: ts,
            }};
            console.log("not implemented!");
        },
        in: 3, out: 1, dynamic: true,
    },
};


module.exports.meta = {
    "news" : {
        in: 1, out:1, dynamic: true,
        title: "News",
        subtitle: "Live news feed from well known providers",
        params: {},
        category: "Feeds", 
        template: "News",
        syntax: "{} news",
        returns: "feed",
        tests: [ [] , [
            {
                meta: {
                    link: "https://www.cnn.com/travel/article/world-10-coolest-neighborhoods-time-out/index.html",
                    date: 1569378729803,
                },
                text: "The world's 10 coolest neighborhoods, according to Time Out"
            }
        ]],
        nl: (args, nl_args) => {
            let ret = "there's a news article ";
            if (nl_args[0].publisher)
                ret += "from publisher " + nl_args[0].publisher + ' ';
            if (nl_args[0].topic)
                ret += "in topic" + (nl_args[0].topic.join ?
                    ('s ' + nl_args[0].topic.join(', ')) : (' ' + nl_args[0].topic)) + ' ';
            if (nl_args[0].category)
                ret += "from source category" + (nl_args[0].category.join ?
                    ('s ' + nl_args[0].category.join(', ')) : (' ' + nl_args[0].category)) + ' ';
            if (nl_args[0].mentions_title)
                ret += "and its title mentions " + JSON.stringify(nl_args[0].mentions_title) + ' ';
            if (nl_args[0].mentions_text)
                ret += "and its text mentions " + JSON.stringify(nl_args[0].mentions_text) + ' ';
            if (nl_args[0].mentions_keywords)
                ret += "and its keywords mention " + JSON.stringify(nl_args[0].mentions_keywords) + ' ';
        },
    },
    /*
    " filtered_news" : {
        in: 1, out: 1, dynamic: true,
        title: "Filtered News",
        subtitle: "Live news feeds, filtered as desired",
        params: {
            "Filter Type" : {
                tooltip: "What should we filter by?",
                type: "string",
                input: {
                    type: "dropdown",
                    options: {
                        "Feed Topic" : "topic"
                        ""
                    }
                }
            }
        }
    }, */
    " custom_filter_news" : {
        in: 1, out: 1, dynamic: true,
        title: "Filtered News",
        subtitle: "(Advanced) Live News feed filtered according to specifications",
        params: {
            "Options" : {
                type: "object",
                tooltip: "filter options",
                input: {
                    type: "disabled",
                },
            },
        },
        category: "Feeds",
        template: "News with {{Options}}",
        returns: "feed",
        syntax: "{{Options}} news",
        tests: [ [] , [
            {
                meta: {
                    link: "https://www.cnn.com/travel/article/world-10-coolest-neighborhoods-time-out/index.html",
                    date: 1569378729803,
                },
                text: "The world's 10 coolest neighborhoods, according to Time Out"
            }
        ]],
    }
};