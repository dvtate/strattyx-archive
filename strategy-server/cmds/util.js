

// linear distribution
// [time start, time end], [range start, range end], time, value
// similar to ardunio's map function
function linearDistribution(t, r, ts, v) {
    // refactor to have 3 args
    if (t) {
        return (ts - t[0]) * (r[1] - r[0]) / (t[0] - t[1]) + r[1];
    } else if (v) {
        return (v - r[0]) * (t[1] - t[0]) / (r[0] - r[1]) + t[1];
    } else {
        throw Error("no output requested");
    }
}

// is a timeline value truthy?
function tlTruthy(value) {
    if (value.type == "value")
        return value.value instanceof Array ? value.value.length : !!value.value;
    else if (value.type == "range")
        // although there is chance that value exactly coincides with timestamp
        // the probability is extremely low and thus users shouldn't rely on this
        return !!(value.value[0] || value.value[1]);
    else
        throw Error(`Unknown type ${value.type} passed to tltruthy (${JSON.stringify(value)})`);
}

// check two arrays for equality
// honestly should change prototype but eh
function arrayEquals(a, b, sort) {
    if (a === b)
        return true;
    if (!a || !b)
        return false;

    if (a.length != b.length)
        return false;

    // if we don't care about order of elements
    if (sort) {
        a = a.sort(sort);
        b = b.sort(sort);
    }

    // look for differeing elems
    for (let i = 0; i < a.length; ++i)
        if (a[i] != b[i])
            return false;

    return true;
}

//
module.exports = {
    feed: require("../data/feed_utils"),
    arrayEquals:  arrayEquals,
    tlTruthy:     tlTruthy,
    tlRangeDistr: linearDistribution,
};
