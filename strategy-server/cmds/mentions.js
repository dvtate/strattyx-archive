// TODO: Change behavior to be like that of newsman


const fuzz = require("fuzzball");
const CERTAINTY_THRESHOLD = 75;

/*
args:
argument 1: texts: [
    {
        meta: {
            link: "",
            title: "",
            description: "",
        },
        text: "",
    },
]

argument 2: terms: ["dog", "cat"],

*/

// are all the needles in the haystack
function contains(haystack, needles) {
    const ret = fuzz
        .extract(haystack, needles, { scorer: fuzz.token_set_ratio })
        .map(t => t[1]);

    return ret;
}


function mentions(terms, texts, options) {
    //console.log(terms);
    //console.log(texts);
    if (!(texts instanceof Array))
        return false;

    // contains any of the terms
    const found = texts.find(text =>
        contains(text.text, terms)
            .some(t => t > CERTAINTY_THRESHOLD));

    if (!found)
        return false;

    // resolutions potentially useful to user
    if (found.meta && options.resolutions)
        options.resolutions.push({
            command: ["mentions", terms ],
            resources: [
                {
                    link: found.meta.link,
                    title: found.meta.title,
                    //description: found.meta.description,
                    relevance: `Certainty of ${ // somewhat wasteful, but eh
                        JSON.stringify(contains(found.text, terms))}% that terms ${
                        JSON.stringify(terms)} are contained in the text`,

                    source: found.meta.source,
                },
            ],
        });

    return true;

}

// export keywords for the parser
module.exports.cmds = {
    "mentions" : (state) => {

        const terms = state.stack.pop(),
              texts = state.stack.pop();

        if (!(terms instanceof Array) || !terms.length)
            return state.stack.push(texts);

        state.stack.push(mentions(terms, texts, {
            // state.resolutions data can be used to generate notifications
            // ./language_documentation.md
            resolutions: state.resolutions
        }));

    },
};

// need to decide on structure for
module.exports.timeline = {
    "mentions" : {
        action: (args, state, ts) => {
            if (args[0].type != "value" || args[1].type != "value")
                throw Error(`Invalid type ${args[0].type} or ${args[1].type} passed to timeline mentions cmd`);

            const found = mentions(args[0].value, args[1].value, {
                resolutions: state.resolutions
            });

            return { [ ts ] : {
                type: "value",
                value: found,
                ts: ts,
            }};
        },
        in: 2, out: 1, static: true,
        args: [
            {
                name: "keywords",
                type: "array,object,string",
                description: "list of keywords to check for"
            }, {
                name: "feed",
                type: "feed,array,object",
                description: "text feed (ie - twitter, news, etc.)"
            },
        ],
        nl: (args, nl_args) => `${nl_args[1] || args[1]} mentions ${nl_args[0] || args[0]}`,
        template: "{{1}} mentions {{0}}",
    },
};


module.exports.meta = {
    "mentions" : {
        in: 2, out: 1, static: true,
        title: "Keyword Mentions",
        subtitle: "Checks a text feed to see if it contains specified keywords",
        params: {
            "Keywords" : {
                type: "list,string",
                tooltip: "list of keywords to check for",
                input: {
                    type: "text",
                }
            },
            "Feed" : {
                type: "feed",
                tooltip: "text feed (ie - twitter, news)",
                input: {
                    type: "disabled",
                },
            }
        },
        nl: (args, nl_args) => `${nl_args[1] || args[1]} mentions ${nl_args[0] || args[0]}`,
        template: "{{Feed}} mentions {{Keywords}}",
        syntax: "{{Feed}} {{Keywords}} mentions",
        category: "Feeds",
        returns: "boolean",
    }
};