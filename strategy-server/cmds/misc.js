
// todo: add **/pow

module.exports.cmds = {
    /*
    although dup and swap allow for improved performance in cases,
    they cause problems as edge cases in lexical analysis and rarely have use cases.
    commenting them out for now...

    // stack operators
    "dup" : state => // duplicate top elem on stack
        state.stack.push(state.stack[state.stack.length - 1]),

    "swap" : state => { // swap top 2 items
        const   v1 = state.stack.pop(),
                v2 = state.stack.pop();
        state.stack.push(v1);
        state.stack.push(v2);
    },
    */

    // dot operator
    "dot" : state => { // {"a":5,"b":6} "a" dot ==> 5
        const member = state.stack.pop(),
              object = state.stack.pop();
        state.stack.push(object[member]);
    },

    "meta": state => {
        const key = state.stack.pop();
        let feed = state.stack.pop();
        feed = feed.map(e => {
            e.text = e.meta[key];
            return e;
        });
        state.stack.push(feed);
    },

    "rand": state => state.stack.push(Math.random()),

    "~=" : state => {
        let arr = state.stack.pop();
        const e = state.stack.pop();
        arr.push(e);
        state.stack.push(arr);
    },

    "json" : state => state.stack.push(JSON.parse(state.stack.pop())),
};

module.exports.timeline = {

    // dot operator
    "dot" : {
        action: (args, state, ts) => {
            if (args[0].value != "value" || args[1].type != "value")
                throw "dot._timeline expected two values, received " + args[1].type + args[0].type;
            return { [ ts ] : {
                type: "value",
                value: args[1].value[args[0].value],
                ts: ts,
            }};
        },
        in: 2, out: 1, static: true,

        args: [
            {
                name: "member",
                type: "string,number",
                description: "name of member containing desired value",
            }, {
                name: "object",
                type: "object,array,feed",
                description: "contains desired member value"
            },
        ],
        nl: (args, nl_args) => `${nl_args[0] || args[0]} in ${nl_args[1] || args[1]}`,
        template: "{{1}} field {{0}}",
    },

    "rand" : {
        action: (args, state, ts) => {
            return {
                [ts] : {
                    type: "value",
                    value: Math.random(),
                }
            };
        },
        in: 0, out: 1, static: false,
        nl: () => "random number between 0 and 1",
    },

    "meta": {
        action: (args, state, ts) => {
            const k = args[0];
            let f = args[1];
            f.value = f.value.map(e => {
                e.text = e.meta[k];
                return e;
            });

            return { [ ts ] : f };
        },
        args: [
            {
                name: "member",
                type: "string",
            }, {
                name: "feed",
                type: "object,array,feed"
            }
        ],
        in: 2, out: 1, static: true,
        nl: (args, nl_args) => `${nl_args[0] || args[0]} from ${nl_args[1]}`,
        template: "{{1}} meta {{0}}"
    },

    "~=" : {
        action: (args, state, ts) => ({
                [ ts ]: {
                    type: "value",
                    value: args[0].value.concat(args[1].value),
                    ts: ts
                }
        }),
        args: [
            {
                name: "self",
                type: "array",
                description: "left hand operand"
            }, {
                name: "value",
                type: "any",
                description: "element to add"
            }
        ],
        in: 2, out: 1, static: true,
        nl: (args, nl_args) => nl_args[0].concat([ nl_args[1] ]),
    },

    "json" : {
        action: (args, state, ts) => {       
            return {
                [ ts ] : {
                    type: "value",
                    value: JSON.parse(args[0]),
                    ts: ts,
                }
            }
        },
        in: 1, out: 1, static: true,
        nl: (args, nl_args) => JSON.parse(nl_args[0]),
    }
};


module.exports.meta = {
    "dot" : {
        in: 2, out: 1, static: true,
        title: "Member Accessor",
        subtitle: "Access a member of a list or dictionary set",
        params: {
            "Member" : {
                type: "string",
                tooltip: "Name of member to access",
                input: {
                    type: "text",
                }
            },
            "Source" : {
                type: "any",
                tooltip: "Contains desired member",
                input: {
                    type: "disabled",
                }
            }
        },
        nl: (args, nl_args) => `${nl_args[0] || args[0]} in ${nl_args[1] || args[1]}`,
        syntax: "{{Source}} {{Member}} dot",
        template: "from {{Source}} get {{Member}}",
        category: "Developer Tools",
        returns: "any",
    },

    "~=" : {
        in: 2, out: 1, static: true,
        title: "Append to List",
        subtitle: "Add an item to the end of a list",
        params: {
            "Item" : {
                type: "any",
                tooltip: "Item to append",
                input: {
                    "type": "text"
                }
            },
            "List" : {
                type: "list",
                tooltip: "List to append item to",
                input: {
                    type: "text",
                    constraints: [
                        "JSON array"
                    ]
                }
            }
        }, 
        nl: (args, nl_args) => nl_args[0].concat([ nl_args[1] ]),
        template: "{{List}} append {{Item}}",
        syntax: "{{Item}} {{List}} ~=",
        category: "Developer Tools",
        returns: "list",
    },

    "json" : {
        in: 1, out: 1, static: true,
        title: "JSON Value",
        subtitle: "JavaScript Object",
        params: {
            "JSON" : {
                type: "string",
                tooltip: "JSON Literal",
                input: {
                    type: "text",
                    constraints: [ "json" ]
                }
            }
        },
        template: "JSON {{JSON}}",
        syntax: "{{JSON}} json",
        category: "Developer Tools",
        returns: "object",
    },

    "rand" : {
        in: 0, out: 1, static: false, dynamic: true,
        title: "Random Number",
        subtitle: "Random Number n where 0 ≤ n < 1",
        params: {},
        template: "Random ∈ [0,1)",
        syntax: "rand",
        returns: "number",
        category: "Math"
    },

    " flipflop" : {
        in: 3, out: 1, static: false, dynamic: true,
        title: "Flipflop Shares",
        subtitle: "Buys shares when buy condition is true and sells when sell condition is true",
        params: {  
            "Asset" : {
                tooltip: "Type of asset for trading",
                type: "string", 
                input: {
                    type: "dropdown",
                    options: {
                        "Cryptocurrency" : "crypto",
                        "Equity" : "equity"
                    },
                }
            },
            "Symbol" : {
                tooltip: "symbol of asset for trading",
                type: "string",
                input: {
                    type: "text",
                    constraints: [ "ticker" ],
                }
            },
            "Quantity" : {
                type: "number",
                tooltip: "Number of shares to use for trading",
                input: {
                    type: "number",
                    constraints: [ "positive" ]
                }
            },
            "Buy" : {
                type: "boolean",
                tooltip: "When to buy in",
                input: {
                    type: "disabled",
                },
            },
            "Sell" : {
                type: "boolean",
                tooltip: "When to pull out",
                input: {
                    type: "disabled"
                }
            },
        }, 
        template: "Using {{Quantity}} shares of {{Asset}} {{Symbol}}, Buy when {{Buy}} Sell when {{Sell}}",
        code: "{{Buy}} {{Sell}} {{Quantity}} {{Symbol}} {{Asset}} [] ~= ~= ~= ~= ~= _flipflop",
        category: "General",
        returns: "string"
    }
};