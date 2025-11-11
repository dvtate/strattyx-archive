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

argument 2: pattern: "\\b(gas|diesel|petrol|oil)\\b"

Example usage:
"@business" twitter_user "\\b(gas(oline)?|diesel|petrol|oil)\\b" match
*/

function match(pattern, texts, options) {
    const re = new RegExp(pattern, "ims")
    let matchObj;
    const found = texts.find(text => {
        matchObj = text.text.match(re)
        return Boolean(matchObj)
    });

    if (!found)
        return false;

    // resolutions potentially useful to user
    if (found.meta && options.resolutions)
        options.resolutions.push({
            command: ["match", pattern ],
            resources: [
                {
                    link: found.meta.link,
                    title: found.meta.title || found.text,
                    //description: found.meta.description,
                    relevance: `Text matches "${matchObj[0]}"`
                },
            ],
        });

    return true;
}

// export keywords for the parser
module.exports.cmds = {
    "match" : (state) => {

        const pattern = state.stack.pop(),
              texts = state.stack.pop();

        state.stack.push(match(pattern, texts, {
            // state.resolutions data can be used to generate notifications
            // ./language_documentation.md
            resolutions: state.resolutions
        }));
    },
};

module.exports.timeline = {
    "match" : {
        action: (args, state, ts) => {
            if (args[0].type != "value" || args[1].type != "value")
                throw Error(`Invalid type ${args[0].type} or ${args[1].type} passed to timeline match cmd`);

            const found = match(args[0].value, args[1].value, {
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
                name: "pattern",
                type: "string",
                description: "regular expression pattern"
            }, {
                name: "feed",
                type: "feed,array,object",
                description: "text feed (ie - twitter, news, etc.)"
            },
        ],
        nl: (args, nl_args) => `${nl_args[1] || args[1]} matches ${nl_args[0] || args[0]}`,
        template: "{{1}} matches {{0}}",
    },
};

module.exports.meta = {
    "match" : {
        in: 2, out: 1, static: true,
        title: "Regular Expression Match",
        subtitle: "Advanced tool for checking text feeds",
        params: {
            "RegExpr" : {
                type: "string",
                tooltip: "Regular Expression Pattern to check for",
                input: {
                    type: "text",
                    constraints: [ "regex" ]
                }
            }, 
            "Feed" : {
                type: "feed",
                tooltip: "Text Feed (ie - from Twitter user)",
                input: {
                    type: "disabled",
                }
            },
        },

        category: "Feeds",
        nl: (args, nl_args) => `${nl_args[1] || args[1]} matches ${nl_args[0] || args[0]}`,
        template: "{{Feed}} matches {{RegExpr}}",
        syntax: "{{Feed}} {{RegExpr}} match",
        returns: "boolean",
        tests: [true, false],
    },
}
