const util = require("./util");

// logical operators
module.exports.cmds = {
    '||' : state => { // or
        const b2 = state.stack.pop(), b1 = state.stack.pop();
        state.stack.push(b1 || b2);
    },
    '&&' : state => { // and
        const b2 = state.stack.pop(), b1 = state.stack.pop();
        state.stack.push(b1 && b2);
    },
    '!' : state => { // not
        state.stack[state.stack.length - 1] =
            !state.stack[state.stack.length - 1];
    },
    // Short circuit
    "or" : async state => {
        const parse = require("../parse/parse");
        const v2 = state.stack.pop(), v1 = state.stack.pop();
        const checkCond = async (v) => {
            let ret;
            if (typeof v == "string")
                ret = await parse(v, state.options);
            else
                return !!v;

            if (ret.bool)
                state.resolutions =
                    state.resolutions.concat(ret.state.resolutions);
            return ret.bool;
        }
        state.stack.push((await checkCond(v1)) || (await checkCond(v1)));
    },

    "and" : async state => {
        const parse = require("../parse/parse");
        const v2 = state.stack.pop(), v1 = state.stack.pop();
        const checkCond = async (v) => {
            let ret;
            if (typeof v == "string")
                ret = await parse(v, state.options);
            else
                return !!v;

            if (ret.bool)
                state.resolutions =
                    state.resolutions.concat(ret.state.resolutions);
            return ret.bool;
        }
        state.stack.push((await checkCond(v1)) || (await checkCond(v1)));
    },

    "tern" : async state => {
        const parse = require("../parse/parse");
        // 3 args
        const cond = state.stack.pop(),
            t = state.stack.pop(),
            f = state.stack.pop();

        //
        const expr = (cond instanceof Array ? cond.length : !!cond) ? t : f;
        const res = await parse(expr);
        state.resolutions = state.resolutions.concat(res.state.resolutions);
        state.stack.push(res.bool);
    }
};

//
module.exports.timeline = {

    // logical operators
    '||' : {
        action: (args, state, ts) => {
            return { [ ts ] : {
                type: "value",
                value: util.tlTruthy(args[0]) || util.tlTruthy(args[1]),
            } };
        },
        in: 2, out: 1, static: true,
        nl: (args, nl_args) => `${nl_args[1] || args[1]} or ${nl_args[0] || args[0]}`,
        template: "{{1}} or {{0}}",
    },
    '&&' : {
        action: (args, state, ts) => {
            return { [ ts ] : {
                type: "value",
                value: util.tlTruthy(args[0]) || util.tlTruthy(args[1]),
            } };
        },
        in: 2, out: 1, static: true,
        nl: (args, nl_args) => `${nl_args[1] || args[1]} and ${nl_args[0] || args[0]}`,
        template: "{{1}} and {{0}}",
    },
    '!' : {
        action: (args, state, ts) => {
            return { [ ts ] : {
                type: "value",
                value: !util.tlTruthy(args[0]),
                ts: ts,
            } };
        },
        in: 1, out: 1, static: true,
        nl: (args, nl_args) => `not ${nl_args[0] || args[0]}`,
        template: "not {{0}}",
    },

    // FIXME: 
    "and" : {
        action: async (args, state, ts) => {
            const tlParse = require("../parse/timeline_parse");
            for (let i = 0; i < 2; i++)
                if (args[i].type != "value")
                    args[i] = {
                        type: "value",
                        value: !util.tlTruthy(args[i]),
                        ts: args[i].ts,
                    };


            let stack = [];
            for (let i = 1; i >= 0; i--) {
                if (typeof args[i].value == "string")
                    stack.push((await tlParse(args[i].value, state.period, state.user, {
                        warn: state.warn,
                        resolutions: state.resolutions
                    })).state.stack.pop());
                else
                    stack.push({ [ts] : args[i] });
            }

            const ret = await tlParse("&&", state.period, state.user, {
                stack: stack,
                warn: state.warn,
                resolutions: state.resolutions
            });
            return ret.state.stack.pop();
        }, in: 2, out: 1, static: false,
        nl: (args, nl_args) => `${nl_args[1] || args[1]} and ${nl_args[0] || args[0]}`,
        template: "{{1}} and {{0}}",
    },
    "or" : {
        action: async (args, state, ts) => {
            const tlParse = require("../parse/timeline_parse");

            for (let i = 0; i < 2; i++)
                if (args[i].type != "value")
                    args[i] = {
                        type: "value",
                        value: !util.tlTruthy(args[i]),
                        ts: args[i].ts,
                    };

            let stack = [];
            for (let i = 1; i >= 0; i--) {
                if (typeof args[i].value == "string")
                    stack.push((await tlParse(args[i].value, state.period, state.user, {
                        warn: state.warn,
                        resolutions: state.resolutions
                    })).state.stack.pop());
                else
                    stack.push({ [ts] : args[i] });
            }

            const ret = await tlParse("||", state.period, state.user, {
                stack: stack,
                warn: state.warn,
                resolutions: state.resolutions
            });
            return ret.state.stack.pop();
        }, in: 2, out: 1, static: false,
        nl: (args, nl_args) => `${nl_args[1] || args[1]} or ${nl_args[0] || args[0]}`,
        template: "{{1}} or {{0}}",
    },
    
    "tern" : {
        action: async (args, state, ts) => {
            state.warn.push("tern : ternary operator currently doesn't support backtests");
            return {
                [ ts ] : args[1]
            };
        },
        in: 3, out: 1, static: true,
        nl: (args, nl_args) => `if ${nl_args[2] || args[2]}, use ${nl_args[1] || args[1]}, else use ${nl_args[0] || args[0]}`
    }
};

        
module.exports.meta = {
    "||" : {
        title: "Or",
        subtitle: "True when either A or B is true",
        in: 2, out: 1, static: true,
        params: {
            "A" : {
                tooltip: "Condition",
                type: "any",
                input: {
                    type: "disabled",
                }
            }, 
            "B" : {
                tooltip: "Condition",
                type: "any",
                input: {
                    type: "disabled",
                }
            },
        },
        category: "Logic",
        template: "{{A}} or {{B}}",
        syntax: "{{A}} {{B}} ||",
        nl: (args, nl_args) => `${nl_args[1] || args[1]} or ${nl_args[0] || args[0]}`,
        returns: "boolean",
        tests: [ true, false ],
    },
    "or" : {
        hidden: true,
        title: "Or",
        subtitle: "[shortcircuit] True when either A or B is true",
        in: 2, out: 1, static: true,
        params: {
            "A" : {
                tooltip: "Condition",
                type: "any",
                input: {
                    type: "disabled",
                }
            }, 
            "B" : {
                tooltip: "Condition",
                type: "any",
                input: {
                    type: "disabled",
                }
            },
        },
        category: "Logic",
        template: "{{A}} or {{B}}",
        syntax: "{{A}} {{B}} or",
        returns: "boolean",
        nl: (args, nl_args) => `${nl_args[1] || args[1]} or ${nl_args[0] || args[0]}`,
        tests: [ true, false ],
    },
    "&&" : {
        title: "And",
        subtitle: "True when both A and B are true",
        in: 2, out: 1, static: true,
        params: {
            "A" : {
                tooltip: "Condition",
                type: "any",
                input: {
                    type: "disabled",
                }
            }, 
            "B" : {
                tooltip: "Condition",
                type: "any",
                input: {
                    type: "disabled",
                }
            },
        },
        category: "Logic",
        template: "{{A}} and {{B}}",
        syntax: "{{A}} {{B}} ||",
        returns: "boolean",
        nl: (args, nl_args) => `${nl_args[1] || args[1]} and ${nl_args[0] || args[0]}`,
        tests: [ true, false ],
        
    },
    "and" : {
        title: "And",
        hidden: true,
        subtitle: "[shortcircuit]True when both A and B are true",
        in: 2, out: 1, static: true,
        params: {
            "A" : {
                tooltip: "Condition",
                type: "any",
                input: {
                    type: "disabled",
                }
            },
            "B" : {
                tooltip: "Condition",
                type: "any",
                input: {
                    type: "disabled",
                }
            },
        },
        category: "Logic",
        template: "{{A}} and {{B}}",
        syntax: "{{A}} {{B}} ||",
        returns: "boolean",
        nl: (args, nl_args) => `${nl_args[1] || args[1]} or ${nl_args[0] || args[0]}`,
        tests: [ true, false ],
    },
    "!" : {
        title: "Not",
        subtitle: "Opposite of given condition",
        in: 2, out: 1, static: true,
        params: {
            "Condition" : {
                tooltip: "Truthy Value",
                type: "any",
                input: {
                    type: "disabled",
                }
            }
        },
        category: "Logic",
        template: "Not {{Condition}}",
        syntax: "{{Condition}} !",
        returns: "boolean",
        nl: (args, nl_args) => `not ${nl_args[0] || args[0]}`,
        tests: [ true, false ],
    },

    "tern" : {
        hidden: true,
        title: "Ternary",
        subtitle: "Use one of two value depending on condition",
        in: 3, out: 1, static: true,
        params: {
            "Condition" : {
                tooltip: "True/False Value",
                type: "boolean",
                input: {
                    type: "disabled",
                }
            }, 
            "TrueValue" : {
                tooltip: "Value to use when condition is true",
                type: "any",
                input: {
                    type: "disabled",
                }
            },
            "FalseValue" : {
                tooltip: "Value to use when condition is false",
                type: "any",
                input: {
                    type: "disabled",
                }
            }
        },
        returns: "any",
        category: "Logic",
        template: "if {{Condition}}, use {{TrueValue}} else use {{FalseValue}}",
        syntax: "{{FalseValue}} {{TrueValue}} {{Condition}} tern",
    }
};