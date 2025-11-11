
const scrape = require("../data/scrape");

module.exports.cmds = {
    "scrape_news" : async state => {
        const to_get = state.stack.pop();
        const feed = state.stack.pop();
        state.stack.push(await scrape.scrapeFeed(feed, to_get));
    }
};

const util = require("./util");
module.exports.timeline = {
    "scrape_news" : {
        action: async (args, state, ts) => {
            if (args[0].type != "value" || args[1].type != "value")
                throw Error("Wrong type passed to _timeline.scrape_news");

            try {
                const feed = await scrape.scrapeFeed(args[1].value, args[0].value);
                return util.feed.toTlValue(feed, { minDate: state.period[0] });
            } catch (e) {
                state.stack.push("failed to scrape news feed, (maybe not scrapeable)");
                return { [ts] : {
                    type: "value",
                    value: [],
                    ts: ts,
                }};
            }
        }, in : 2, out : 1, dynamic: true,
        args: [
            {
                name: "Field",
                type: "string",
                description: "content to be scaped",
                reccomendations: ["text","title","summary","keywords"],
            },
            {
                name: "Feed",
                type: "feed,array,object",
                description: "news feed to scrape articles from (ie - news, gnews, etc.)"
            },
        ],
        nl: (args, nl_args) => `${nl_args[0] || args[0]} scraped from ${nl_args[1] || args[1]}`,
        template: "scrape {{0}} from {{1}}",
    },
};

module.exports.meta = {

};
