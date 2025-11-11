// todo: add **/pow

module.exports.cmds = {

    // math operators
    '+' : state => {
        const v = state.stack.pop();
        state.stack[state.stack.length - 1] += v;
    },
    '-' : state => {
        const v = state.stack.pop();
        state.stack[state.stack.length - 1] -= v;
    },
    '*' : state => {
        const v = state.stack.pop();
        state.stack[state.stack.length - 1] *= v;
    },
    '/' : state => {
        const v = state.stack.pop();
        state.stack[state.stack.length - 1] /= v;
    },
    "abs" : state => {
        state.stack[state.stack.length - 1] =
            Math.abs(state.stack[state.stack.length - 1]);
    },
    "**" : state => {
        const exp = state.stack.pop();
        state.stack.push(Math.pow(state.stack.pop(), exp));
    },

};


const util = require("./util");


function math_action(args, state, ts, operator) {
//    console.log(args);
    if (args[0].type == "range")
        return { [ts] : {
            type: "range",
            value: [operator(args[0].value[0], (args[1].type == "range" ?
                        args[1].value[0] : args[1].value)),
                    operator(args[0].value[1], (args[1].type == "range" ?
                        args[1].value[1] : args[1].value))],
            ts: ts,
        }};

    else if (args[1].type == "range")
        return { [ts] : {
            type: "range",
            value: [operator(args[0].value, args[1].value[0]),
                    operator(args[0].value, args[1].value[1])],
            ts: ts,
        }};

    else if (args[0].type == "value" && args[1].type == "value")
        return { [ ts ] : {
            type: "value",
            value: operator(args[0].value, args[1].value),
            ts: ts,
        }};

    else
        return Error("timeline parse: math: invalid type");

}

module.exports.timeline = {
    // math operators
    '+' : {
        action: (args, state, ts) => {
            if (args[0].type == "range")
                return { [ts] : {
                    type: "range",
                    value: [ (args[1].type == "range" ? args[1].value[0] : args[1].value) + args[0].value[0],
                             (args[1].type == "range" ? args[1].value[1] : args[1].value) + args[0].value[1] ],
                }};
            else if (args[1].type == "range")
                return { [ts] : {
                    type: "range",
                    value: [ args[1].value[0] + args[0].value,
                             args[1].value[1] + args[0].value ],
                }};
            else if (args[0].type == "value" && args[1].type == "value")
                return { [ ts ] : {
                    type: "value",
                    value: args[1].value + args[0].value,
                }};
            else
                return Error("timeline parse: +: invalid type");

        },  
        in: 2, out: 1, static: true,
        args: [
            {
                name: "value 2",
                type: "number,string"
            }, {
                name: "value 1",
                type: "number,string",
            },
        ],
        nl: (args, nl_args) => `(${nl_args[1] || args[1]}) + (${nl_args[0] || args[0]})`,
        template: "{{1}} + {{0}}",
    },
    '-' : {
        action: (args, state, ts) => {
            if (args[0].type == "range")
                return { [ts] : {
                    type: "range",
                    value: [ (args[1].type == "range" ? args[1].value[0] : args[1].value) - args[0].value[0],
                             (args[1].type == "range" ? args[1].value[1] : args[1].value) - args[0].value[1] ],
                }};
            else if (args[1].type == "range")
                return { [ts] : {
                    type: "range",
                    value: [ args[1].value[0] - args[0].value,
                             args[1].value[1] - args[0].value ],
                }};
            else if (args[0].type == "value" && args[1].type == "value")
                return { [ ts ] : {
                    type: "value",
                    value: args[1].value - args[0].value,
                }};
            else
                return Error("timeline parse: -: invalid type");

        },
          
        in: 2, out: 1, static: true,
        args: [
            {
                name: "value 2",
                type: "number,string"
            }, {
                name: "value 1",
                type: "number,string",
            },
        ],
        nl: (args, nl_args) =>  {
            if (nl_args[1] == "now")
                if (typeof nl_args[0] == "number")
                    return require("./date").intervalString(nl_args[0]) + " ago";
                else if (typeof nl_args[0] == "string" && nl_args[0].startsWith("date: "))
                    return nl_args[0].replace("date: ", "") + " ago";

            return `(${nl_args[1] || args[1]}) - (${nl_args[0] || args[0]})`;

        },
        template: "{{1}} - {{0}}",
    },
    '*' : {
        action: (args, state, ts) => {
            if (args[0].type == "range")
                return { [ts] : {
                    type: "range",
                    value: [ (args[1].type == "range" ? args[1].value[0] : args[1].value) * args[0].value[0],
                             (args[1].type == "range" ? args[1].value[1] : args[1].value) * args[0].value[1] ],
                }};
            else if (args[1].type == "range")
                return { [ts] : {
                    type: "range",
                    value: [ args[1].value[0] * args[0].value,
                             args[1].value[1] * args[0].value ],
                }};
            else if (args[0].type == "value" && args[1].type == "value")
                return { [ ts ] : {
                    type: "value",
                    value: args[1].value * args[0].value,
                }};
            else
                return Error("timeline parse: *: invalid type");

        },
        in: 2, out: 1, static: true,
        args: [
            {
                name: "value 2",
                type: "number"
            }, {
                name: "value 1",
                type: "number",
            },
        ],
        nl: (args, nl_args) => `(${nl_args[1] || args[1]}) * (${nl_args[0] || args[0]})`,
        template: "{{1}} * {{0}}",
    },
    '/' : {
        action: (args, state, ts) => {
            if (args[0].type == "range")
                return { [ts] : {
                    type: "range",
                    value: [ (args[1].type == "range" ? args[1].value[0] : args[1].value) / args[0].value[0],
                             (args[1].type == "range" ? args[1].value[1] : args[1].value) / args[0].value[1] ],
                }};
        
            else if (args[1].type == "range")
                return { [ts] : {
                    type: "range",
                    value: [ args[1].value[0] / args[0].value,
                             args[1].value[1] / args[0].value ],
                }};
        
            else if (args[0].type == "value" && args[1].type == "value")
                return { [ ts ] : {
                    type: "value",
                    value: args[1].value / args[0].value,
                }};
        
            else
                return Error("timeline parse: /: invalid type");

        },
        in: 2, out: 1, static: true,
        args: [
            {
                name: "value 2",
                type: "number"
            }, {
                name: "value 1",
                type: "number",
            },
        ],
        nl: (args, nl_args) => `(${nl_args[1] || args[1]}) / (${nl_args[0] || args[0]})`,
        template: "{{1}} / {{0}}",
    },
    "**" : {
        action: (args, state, ts) =>
            math_action(args, state, ts, (a, b) => Math.pow(a, b)),
        in : 2, out: 1, static: true,
        args: [
            {
                name: "value 2",
                type: "number"
            }, {
                name: "value 1",
                type: "number",
            },
        ],
        nl: (args, nl_args) => `(${nl_args[1] || args[1]}) to the (${nl_args[0] || args[0]}) power`,
        template: "{{1}} ^ {{0}}",
    },
    "abs" : {
        action: (args, state, ts) => {
            if (args[0].type == "value") {
                return { [ts] : {
                    type: "value",
                    value: args[0].value,
                    ts: ts,
                }}

            // find x-intercept
            } else if (args[0].type == "range") {
                const transition_ts = util.tlRangeDistr(args[0].ts_range, args[0].value, null, 0);
                if (transition_ts > args[0].ts_range[0] && transition_ts < args[0].ts_range[1])
                    return { [ts] : {
                            type: "range",
                            value: [Math.abs(args[0].value[0]), 0],
                            ts: ts,
                            ts_range: [ args[0].ts_range[0], transition_ts ],
                        },
                        [transition_ts] : {
                            type: "range",
                            value: [0, Math.abs(args[0].value[1])],
                            ts: ts,
                            ts_range: [ args[0].ts_range[0], transition_ts ],
                        }
                    }
                else
                    return { [ts] : {
                        type: "range"
                    }};
            }
        },
        in: 1, out: 1, static: true,
        args: [
            {
                name: "value",
                type: "number"
            }
        ],
        nl: (args, nl_args) => `Absolute Value of (${nl_args[0] || args[0]})`,
        template: "Absolute Value {{1}}",
    },
};


function basicMathMeta(operator, opts) {
    let ret = {
        in: 2, out: 1, static: true,
        title: "Plus",
        subtitle: "Adds two values", 
        nl: (args, nl_args) => `(${nl_args[1] || args[1]}) ${operator} (${nl_args[0] || args[0]})`,
        params: {
            "A" : {
                tooltip: "First Number",
                type: "any",
                input: {
                    type: "number",
                }
            },
            "B" : {
                tooltip: "Second Number",
                type: "any",
                input: {
                    type: "number",
                }
            },
        },
        category: "Math",
        template: `{{A}} ${operator} {{B}}`,
        syntax: `{{A}} {{B}} ${operator}`,
        returns: "number",
    };
    return Object.assign(ret, opts);
}


module.exports.meta = {

    "+" : basicMathMeta('+', {
        returns: "number,string"
    }),
    "-" : basicMathMeta('-', {
        title: "Minus",
        subtitle: "Subtracts two values",
    }), 
    "*" : basicMathMeta('-', {
        title: "Times",
        subtitle: "Multiplies two values",
    }),
    "/" : basicMathMeta('-', {
        title: "Minus",
        subtitle: "Subtracts two values",
    }),
    "**" : basicMathMeta('**', {
        title: "Power",
        subtitle: "Raise a number to a power",
        nl: (args, nl_args) => `(${nl_args[1] || args[1]}) to the (${nl_args[0] || args[0]}) power`,
        params: {
            "Base" : {
                tooltip: "Number to raise to a power",
                type: "number",
                input: {
                    type: "number",
                }
            },
            "Exponent" : {
                tooltip: "Power to raise base to",
                type: "number",
                input: {
                    type: "number",
                }
            }
        },
        template: "{{Base}} ^ {{Power}}",
        
    }),

    // TODO: make an operator to handle all the unary operator cases
    "abs" : {
        in: 1, out: 1, static: true,
        title: "Absolute Value",
        subtitle: "Positive Value of a number",
        nl: (args, nl_args) => `absolute value ${nl_args[0] || args[0]}`,
        params: {
            "Value" : {
                tooltip: "Number to take absolute value of",
                type: "number",
                input: {
                    type: "number",
                }
            }
        },
        category: "Math",
        template: "ABS {{Value}}",
        syntax: "{{Value}} abs",
        returns: "number",
    }
}