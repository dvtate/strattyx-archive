

// only keep feed items within certain timespan (to reduce server load)
module.exports.filterTime = (feed, min_date, max_date) => {
    return feed.filter(item => {
        if (min_date && item.meta.date < min_date)
            return false;
        if (max_date && item.meta.date > max_date)
            return false;

        return true;
    });
};

// convet a feed to a timeline value
// converts item dates into tlvalue keys
function toTlValue(feed, options) {
    if (!options)
        options = {};
    const ret = {
        "default" : {
            type: "value",
            value: [],
            ts: "default",
        },
    };

    feed.forEach(item => {
        let date = item.meta.date;
        if (!date)
            throw Error("timeline: feed missing date");

        // if there is an item in the data older than start of period,
        // this means that the data comes from across the peiod and not
        // just at the end. However this item is too old to be included
        // in results
        if (date < options.minDate) {
            options.goodData = true;
            return;
        }
        if (!ret[date])
            ret[date] = {
                type: "value",
                value: [ item ],
                ts: date,
            };
        // two items have same date
        else if (ret[date].value.push)
            ret[date].value = ret[date].value.push(item);

    });

    return ret;
}

module.exports.toTlValue = toTlValue;
