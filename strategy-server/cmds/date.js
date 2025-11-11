

// Dates are epoch ms

module.exports.cmds = {
    "date" : state => state.stack.push(genDate(state.stack.pop())),
    "now" : state => state.stack.push(Date.now()),
};

module.exports.timeline = {
    "date" : {
        action: (args, state, ts) => {
            if (args[0].type == "value")
                return { [ ts ] : {
                    type: "value",
                    value: genDate(args[0].value),
                    ts: ts,
                }};
            else if (args[0].type == "range")
                return { [ ts ] : args[0] }
            else
                throw Error("invalid type " + args[0].type + "passed to tl date");
        },
        in: 1, out: 1, static: true,
        args: [ {
            name: "timestamp",
            description: "relevant date in time",
            type: "number,string"
        } ],
        nl: (args, nl_args) => {
            try {
                nl_args[0] = genDate(nl_args[0]);
            } catch (e) {
                console.error("nl date: ", {args}, e);
                return "date";
            }

            if (typeof nl_args[0] == 'string')
                return nl_args[0]; //isNaN(Date.parse(args[0])) ? args[0] + " ago" : args[0];

            return nl_args[0] > 946706400000
                ? "date: "(new Date(nl_args[0])).toString()
                : "date: " + intervalString(nl_args[0]);
        },
        template: "date {{0}}"

    },
    "now" : {
        action: (args, state, ts) => {
            return { [ ts ] : {
                type: "range",
                value: state.period,
                ts: ts,
                ts_range: state.period,
            }};
        },
        in: 0, out: 1,
        dynamic: true, // changes over time
        args: [],
        nl: () => "now",
        template: "now",
    },
};

// process date command (pushes epoch ms onto stack)
function genDate(str) {

    // already epoch ms
    if (!isNaN(str))
        return Number(str);

    // empty/invalid string arg ==> today's date
    if (!str || typeof(str) != "string" || str.length == 0)
        return Date.now();

    // attempt to parse date str
    const ret = Date.parse(str);

    // not handled by default so we convert manually
    if (!ret || isNaN(ret)) {
        // equivalent millis
        const ms_value = t => {
            const units = {
                year : 31536000000, years : 31536000000,  yr : 31536000000,
                    yrs : 31536000000, y : 31536000000,
                week : 604800000, weeks : 604800000, wk : 604800000,
                    wks : 604800000, w : 604800000,
                day : 86400000, days : 86400000, d : 86400000,
                hour : 3600000,  hours : 3600000,  hrs : 3600000,
                    hr : 3600000, h : 3600000,
                minute : 60000, minutes : 60000, min : 60000, mins : 60000,
                    m : 60000,
                second : 1000, seconds : 1000, sec : 1000,
            };
            return units[t] || NaN;
        };

        // split string into [1, year, 6, days, 2, hours, ...]
        const tokenize = s => {
            // "6years2days",1 => "years"
            const getTok = (s, i) => { // string, offset
                const numerals = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '-'];
                const isDig = numerals.includes(s[i]);
                const start = i;
                while (i < s.length && numerals.includes(s[i]) == isDig)
                    i++;

                return s.slice(start, i);
            };

            let ret = [];
            let i = 0;
            while (i < s.length) {
                const tok = getTok(s, i);
                i += tok.length;
                ret.push(tok);
            }
            return ret;
        };

        // remove spaces
        str = str.replace(/\s/, "");
        let ret = 0;

        // process tokens
        tokenize(str).forEach((tok, ind, arr) => {
            if (isNaN(tok)) // days, weeks, etc.
                if (!arr[ind - 1] || isNaN(arr[ind - 1]))
                    ret += ms_value(tok); // "day"
                else if (!isNaN(arr[ind - 1]))
                    ret += JSON.parse(arr[ind - 1]) * ms_value(tok); // "6 days" == 6*day()
            // numbers in strings don't get handled correctly
        });

        return ret;
    }

    return ret;
}

function intervalString(millis) {
    const units = {
        "seconds" : 1000,
        "minutes" : 1000 * 60,
        "hours" : 1000 * 60 * 60,
        "days" : 1000 * 60 * 60 * 24,
    };

    for (const u in units) {
        let v = millis / units[u];
        if (v < 60 && v > 1)
            return `${v} ${u}`;
    }

    // ??
    return millis > units.days
        ? `${millis / units.days} days`
        : `${millis / units.hours} hours`;
}
module.exports.intervalString = intervalString;
module.exports.genDate = genDate;


module.exports.meta = {
    "now" : {
        in: 0, out: 1,
        dynamic: true, // changes over time
        title: "Now",
        subtitle: "Number of Miliseconds between 1970-1-1 and now",
        params: { },
        nl: () => "now",
        template: "Now",
        syntax: "now",
        category: "Time",
        returns: "number,date",
    },
    "date" : {
        title: "Datetime",
        subtitle: "Specific Point in Time, converted to an epoch millisecond",
        in: 1, out: 1,
        static: true,
        params: {
            "Date" : {
                tooltip: "date/datetime ie - 2025-1-1 1:55 pm est",
                type: "string",
                input: {
                    type: "date",
                }
            }
        },
        nl: (args, nl_args) => {
            try {
                nl_args[0] = genDate(nl_args[0]);
            } catch (e) {
                console.error("nl date: ", {args}, e);
                return "date";
            }

            if (typeof nl_args[0] == 'string')
                return nl_args[0]; //isNaN(Date.parse(args[0])) ? args[0] + " ago" : args[0];

            return nl_args[0] > 946706400000
                ? "date: "(new Date(nl_args[0])).toString()
                : "date: " + intervalString(nl_args[0]);
        },
        template: "{{Date}}",
        syntax: "{{Date}} date",
        category: "Time",
        returns: "number,date",
    },
    " date.interval" : {
        title: "Time Interval",
        subtitle: "An interval of time converted to milliseconds",
        in: 1, out: 1,
        static: true,
        params: {
            "Quantity" : {
                tooltip: "Number of <Units>",
                type: "number",
                input: {
                    type: "number",
                    constraints: [ "positive" ]
                }
            },
            "Days" : {
                tooltip: "Interval Units",
                type: "string",
                input: {
                    type: "dropdown", 
                    options: {
                        "Weeks" : "weeks",
                        "Days" : "days",
                        "Hours" : "hrs",
                        "Minutes" : "mins",                       
                    }
                }
            },
        },
        template: "{{Quantity}} {{Days}}",
        syntax: "{{Quantity}} {{Days}} + date",
        category: "Time",
        returns: "number",
    }
}