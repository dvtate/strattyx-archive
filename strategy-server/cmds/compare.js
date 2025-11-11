
// comparing valuess


// symbols dictionary
module.exports.cmds = {
    // comparison operators
    "==" : state => state.stack.push(
        cmp(state.stack.pop(), state.stack.pop()) == 0),
    '<'  : state => state.stack.push(
        cmp(state.stack.pop(), state.stack.pop()) <  0),
    '>'  : state => state.stack.push(
        cmp(state.stack.pop(), state.stack.pop()) >  0),

    // instead of `!=` do `== !`
    // instead of `>=` do `< !`
    // instead of `<=` do `> !`

    // properly implementing the other 3 would be a waste of time
    // and not provide much benefits
};


const util = require("./util");


/*
For such simple operations these commands are unfortunately quite complicated as they
all must be able to act on value ranges (ie - `now`) in addition to regular values
*/

module.exports.timeline = {
    "==" : {
        action: (args, state, ts) => {
            // assume ranges never equate as reality is probabalistic
            //      (should compare difference to set tolerance)
            // following expression returns true if date is within a month of 2020-1-1
            // "2020-1-1" date now - "1 month" date <
            if (args[0].type == "range" || args[1].type == "range" || args[0].type != args[1].type)
                return {
                    [ ts ] : {
                        type: "value",
                        value: false,
                        ts: ts,
                    }
                };

            if (args[0].type == "value" && args[1].type == "value")
                return {
                    [ ts ] : {
                        type: "value",
                        value: args[0].value == args[1].value,
                        ts: ts,
                    }
                };

            throw Error("unknown type passed to == in timeline");

        },
        in: 2, out: 1, static: true,
        args: [
            {
                "name": "value 2",
                "type": "any",
            }, {
                "name": "value 1",
                "type": "any"
            },
        ],
        nl: (args, nl_args) => `${nl_args[1] || args[1]} equals ${nl_args[0] || args[0]}`,
        template: "{{1}} equals {{0}}"
    },
    '<'  : {
        // sorry for complex branching logic...
        // there's probably a procedural approach that's easier to read...
        action: (args, state, ts) => {

            if (args[0].type == "value" && args[1].type == "value")
                return {
                    [ts] : {
                        type: "value",
                        value: cmp(args[0].value, args[1].value) < 0,
                        ts: ts,
                    }
                };

             if (args[0].type == "range") {
                if (args[1].type == "range") {
                    /* This is a lot of hard maths that shouldn't be needed

                    // construct & solve system of equations
                    const m_0 = (args[0].value[1] - args[0].value) /
                        (args[0].ts_range[1] - args[0].ts_range[0]);
                    const m_1 = (args[1].value[1] - args[1].value) /
                        (args[1].ts_range[1] - args[1].ts_range[0]);

                    // same slope == parallel/coencideing
                    if (m_0 == m_1)
                        return { [ts] : {
                            type: "value",
                            value: util.tlRangeDistr(args[0].ts_range, args[0].value, args[0].ts_range[0])
                                == util.tlRangeDistr(args[1].ts_range, args[1].value, args[0].ts_range[0]),
                            ts: ts,
                            ts_range: args[0].ts_range,
                        }};

                    const b_0 = -m_0 * args[0].ts_range[0] + args[1].value[0];
                    const b_1 = -m_1 * args[1].ts_range[0] + args[1].value[0];
                    const transition_t = (b_1 - b_0) / (m_0 - m_1);
                    const transition_v = m_0 * transition_v + b_0;
                    if (transition_t > args[0].ts_range[0] && transition_t < args[0].ts_range[1])
                        return {
                            [ts] : {
                                type: "value",
                                value: ,
                                ts: ts,
                                ts_range: [args[0].ts_range[0], transition_t],
                            }, // opposite .value
                            [transition_t] : {
                                type: "value",
                                value: ,
                                ts: ts,
                                ts_range: [transition_t, args[0].ts_range[0]];
                            },
                        };
                    else if () // gt all pts, lt all pts...
                    */throw Error("not implemented for now");

                } else if (args[1].type == "value") {
                    // at what timestamp would the range be at args[1]'s value
                    const intersect_ts = util.tlRangeDistr(
                        args[0].ts_range, args[0].value, null, args[1].value);
                    const slope = args[0].value[1] - args[0].value[0];

                    // always lt
                    if ((slope > 0 && intersect_ts < args[0].ts_range[0])
                        || (slope < 0 && intersect_ts > args[0].ts_range[1]))
                        return { [ts] : {
                            type: "value",
                            value: true,
                            ts: ts,
                        }};
                    // always gt
                    if ((slope > 0 && intersect_ts > args[0].ts_range[0])
                        || (slope < 0 && intersect_ts < args[0].ts_range[1]))
                        return { [ts] : {
                            type: "value",
                            value: false,
                            ts: ts,
                        }};

                    // transition from gt/lt to lt/gt at intersect_ts
                    return {
                        [ts] : {
                            type: "value",
                            value: slope < 0,
                            ts: ts,
                        },
                        [intersect_ts] : {
                            type: "value",
                            value: slope > 0,
                            ts: intersect_ts,
                        },
                    };
                } else {
                    throw Error("unknown type passed to < in timeline");
                }

            } else if (args[1].type == "range") {
                // at what timestamp would the range be at args[1]'s value
                const intersect_ts = util.tlRangeDistr(
                    args[1].ts_range, args[1].value, null, args[0].value);
                const slope = args[1].value[1] - args[1].value[0];

                // always lt
                if ((slope > 0 && intersect_ts < args[1].ts_range[0])
                    || (slope < 0 && intersect_ts > args[1].ts_range[1]))
                    return { [ts] : {
                        type: "value",
                        value: false,
                        ts: ts,
                    }};
                // always gt
                if ((slope > 0 && intersect_ts > args[1].ts_range[0])
                    || (slope < 0 && intersect_ts < args[1].ts_range[1]))
                    return { [ts] : {
                        type: "value",
                        value: true,
                        ts: ts,
                    }};

                // transition from gt/lt to lt/gt at intersect_ts
                return {
                    [ts] : {
                        type: "value",
                        value: slope > 0,
                        ts: ts,
                    },
                    [intersect_ts] : {
                        type: "value",
                        value: slope < 0,
                        ts: intersect_ts,
                    },
                };
            } else {
                throw Error("unknown type passed to < in timeline");
            }

        },
        in: 2, out: 1, static: true,
        args: [
            {
                "name": "value 2",
                "type": "number",
            }, {
                "name": "value 1",
                "type": "number"
            },
        ],
        nl: (args, nl_args) => `${nl_args[1] || args[1]} < ${nl_args[0] || args[0]}`,
        template: "{{1}} < {{0}}"
    },

    '>'  : {
        action: (args, state, ts) => {
            if (args[0].type == "value" && args[1].type == "value")
                return {
                    [ts] : {
                        type: "value",
                        value: cmp(args[0].value, args[1].value) > 0,
                        ts: ts,
                    }
                };

             if (args[0].type == "range") {
                if (args[1].type == "range") {
                    /* This is a lot of hard maths that shouldn't be needed

                    // construct & solve system of equations
                    const m_0 = (args[0].value[1] - args[0].value) /
                        (args[0].ts_range[1] - args[0].ts_range[0]);
                    const m_1 = (args[1].value[1] - args[1].value) /
                        (args[1].ts_range[1] - args[1].ts_range[0]);

                    // same slope == parallel/coencideing
                    if (m_0 == m_1)
                        return { [ts] : {
                            type: "value",
                            value: util.tlRangeDistr(args[0].ts_range, args[0].value, args[0].ts_range[0])
                                == util.tlRangeDistr(args[1].ts_range, args[1].value, args[0].ts_range[0]),
                            ts: ts,
                            ts_range: args[0].ts_range,
                        }};

                    const b_0 = -m_0 * args[0].ts_range[0] + args[1].value[0];
                    const b_1 = -m_1 * args[1].ts_range[0] + args[1].value[0];
                    const transition_t = (b_1 - b_0) / (m_0 - m_1);
                    const transition_v = m_0 * transition_v + b_0;
                    if (transition_t > args[0].ts_range[0] && transition_t < args[0].ts_range[1])
                        return {
                            [ts] : {
                                type: "value",
                                value: ,
                                ts: ts,
                                ts_range: [args[0].ts_range[0], transition_t],
                            }, // opposite .value
                            [transition_t] : {
                                type: "value",
                                value: ,
                                ts: ts,
                                ts_range: [transition_t, args[0].ts_range[0]];
                            },
                        };
                    else if () // gt all pts, lt all pts...
                    */throw Error("not implemented for now");

                } else if (args[1].type == "value") {
                    // at what timestamp would the range be at args[1]'s value
                    const intersect_ts = util.tlRangeDistr(
                        args[0].ts_range, args[0].value, null, args[1].value);
                    const slope = args[0].value[1] - args[0].value[0];

                    // always lt
                    if ((slope > 0 && intersect_ts < args[0].ts_range[0])
                        || (slope < 0 && intersect_ts > args[0].ts_range[1]))
                        return { [ ts ] : {
                            type: "value",
                            value: false,
                            ts: ts,
                        }};

                    // always gt
                    if ((slope > 0 && intersect_ts > args[0].ts_range[0])
                        || (slope < 0 && intersect_ts < args[0].ts_range[1]))
                        return { [ ts ] : {
                            type: "value",
                            value: true,
                            ts: ts,
                        }};

                    // transition from gt/lt to lt/gt at intersect_ts
                    return {
                        [ts] : {
                            type: "value",
                            value: slope > 0,
                            ts: ts,
                        },
                        [intersect_ts] : {
                            type: "value",
                            value: slope < 0,
                            ts: intersect_ts,
                        },
                    };
                } else {
                    throw Error("unknown type passed to < in timeline");
                }

            } else if (args[1].type == "range") {
                // at what timestamp would the range be at args[1]'s value
                const intersect_ts = util.tlRangeDistr(
                    args[1].ts_range, args[1].value, null, args[0].value);
                const slope = args[1].value[1] - args[1].value[0];

                // always lt
                if ((slope > 0 && intersect_ts < args[1].ts_range[0])
                    || (slope < 0 && intersect_ts > args[1].ts_range[1]))
                    return { [ts] : {
                        type: "value",
                        value: true,
                        ts: ts,
                    }};

                // always gt
                if ((slope > 0 && intersect_ts > args[1].ts_range[0])
                    || (slope < 0 && intersect_ts < args[1].ts_range[1]))
                    return { [ts] : {
                        type: "value",
                        value: false,
                        ts: ts,
                    }};

                // transition from gt/lt to lt/gt at intersect_ts
                return {
                    [ts] : {
                        type: "value",
                        value: slope < 0,
                        ts: ts,
                    },
                    [intersect_ts] : {
                        type: "value",
                        value: slope > 0,
                        ts: intersect_ts,
                    },
                };
            } else {
                throw Error("unknown type passed to < in timeline");
            }
        },
        in: 2, out: 1, static: true,
        args: [
            {
                "name": "value 2",
                "type": "number",
            }, {
                "name": "value 1",
                "type": "number"
            },
        ],

        nl: (args, nl_args) => `${nl_args[1] || args[1]} > ${nl_args[0] || args[0]}`,
        template: "{{1}} > {{0}}",

    },

};


// v1 - v2
function cmp(v2, v1) {
    // js type system retarded
    if (typeof(v1) == typeof(v2) || isNaN(v1) == isNaN(v2)) {
        if (typeof(v1) == "number")
            return v1 - v2;
        else if (typeof(v1) == "string")
            return v1 > v2 ? 1 : v1 < v2 ? -1 : 0;
    // dispirate types ...
    } else {
        console.error(`disparate types passed to compare(${typeof(v1)}:${v1}, ${typeof(v2)}:${v2})`);
        throw "type-error";
    }
};


module.exports.meta = {
    "==" : {
        in: 2, out: 1, static: true,
        title: "Equality",
        subtitle: "Check if two values are equal",
        params: {
            "A" : {
                tooltip: "First value",
                type: "any",
                input: {
                    type: "number",
                    constraints: []
                },
            }, "B" : {
                tooltip: "Second value",
                type: "any",
                input: {
                    type: "number",
                    constraints: []
                },
            }
        },
        nl: (args, nl_args) => `${nl_args[1] || args[1]} ≟ ${nl_args[0] || args[0]}`,
        template: "{{A}} ≟ {{B}}",
        syntax: "{{A}} {{B}} ==",
        category: "Compare",
        returns: "boolean",
    },

    "!=" : {
        in: 2, out: 1, static: true,
        title: "Inequality",
        subtitle: "Check if two values are different",
        params: {
            "A" : {
                tooltip: "First value",
                type: "any",
                input: {
                    type: "number",
                    constraints: []
                },
            }, "B" : {
                tooltip: "Second value",
                type: "any",
                input: {
                    type: "number",
                    constraints: []
                },
            }
        },
        nl: (args, nl_args) => `${nl_args[1] || args[1]} ≠ ${nl_args[0] || args[0]}`,
        template: "{{A}} ≠ {{B}}",
        syntax: "{{A}} {{B}} == !",
        category: "Compare",
        returns: "boolean",
    },
    ">" : {
        in: 2, out: 1, static: true,
        title: "Greater than",
        subtitle: "Check the one value is greater than another",
        params: {
            "A" : {
                tooltip: "Bigger value",
                type: "any",
                input: {
                    type: "number",
                    constraints: []
                },
            }, "B" : {
                tooltip: "Smaller value",
                type: "any",
                input: {
                    type: "number",
                    constraints: []
                },
            }
        },
        nl: (args, nl_args) => `${nl_args[1] || args[1]} > ${nl_args[0] || args[0]}`,
        template: "{{A}} > {{B}}",
        syntax: "{{A}} {{B}} >",
        category: "Compare",
        returns: "boolean",
    },
    "<" : {
        in: 2, out: 1, static: true,
        title: "Less than",
        subtitle: "Check the one value is less than another",
        params: {
            "A" : {
                tooltip: "Smaller value",
                type: "any",
                input: {
                    type: "number",
                    constraints: []
                },
            }, "B" : {
                tooltip: "Bigger value",
                type: "any",
                input: {
                    type: "number",
                    constraints: []
                },
            }
        },
        nl: (args, nl_args) => `${nl_args[1] || args[1]} < ${nl_args[0] || args[0]}`,
        template: "{{A}} < {{B}}",
        syntax: "{{A}} {{B}} <",
        category: "Compare",
        returns: "boolean",
    },
    
    " synthetic >=" : {
        in: 2, out: 1, static: true,
        title: "Greater Than or Equal To",
        subtitle: "Check the one value is greater than or equal to another",
        params: {
            "A" : {
                tooltip: "Bigger value",
                type: "any",
                input: {
                    type: "number",
                    constraints: []
                },
            }, "B" : {
                tooltip: "Smaller value",
                type: "any",
                input: {
                    type: "number",
                    constraints: []
                },
            }
        },
        nl: (args, nl_args) => `${nl_args[1] || args[1]} ≥ ${nl_args[0] || args[0]}`,
        template: "{{A}} ≥ {{B}}",
        syntax: "{{A}} {{B}} < !",
        category: "Compare",
        returns: "boolean",
    },

    " synthetic <=" : {
        in: 2, out: 1, static: true,
        title: "Less than or equal to",
        subtitle: "Check the one value is less than or equal to another",
        params: {
            "A" : {
                tooltip: "Smaller value",
                type: "any",
                input: {
                    type: "number",
                    constraints: []
                },
            }, "B" : {
                tooltip: "Bigger value",
                type: "any",
                input: {
                    type: "number",
                    constraints: []
                },
            }
        },
        nl: (args, nl_args) => `${nl_args[1] || args[1]} < ${nl_args[0] || args[0]}`,
        template: "{{A}} ≤ {{B}}",
        syntax: "{{A}} {{B}} > !",
        category: "Compare",
        returns: "boolean",
    },

};