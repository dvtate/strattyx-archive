const globals = require("../globals");
const request = require("request-promise-native");

let cache = { };

async function preCache() {
    const proms = Object.keys(cache).map(fetchNews);
    await Promise.all(proms);
}

function makeUrl(args) {
    if (typeof args == "string")
        return args;
    let url = globals.newsman_base_url + "/filter";
    let needAmp = false;
    for (const opt in args) {
        // python time is in seconds
        if (opt == "start" || opt == "end")
            args[opt] = Math.round(args[opt] / 1000);

        if (needAmp) {
            url += '&';
        } else {
            url += '?';
            needAmp = true;
        }

        if (args[opt] instanceof Array) {
            if (args[opt][0])
                url += `${opt}=${encodeURIComponent(args[opt][0])}`;
            for (let i = 1; i < args[opt].length; i++)
                url += `&${opt}=${encodeURIComponent(args[opt][i])}`;
        } else {
            url += `${opt}=${encodeURIComponent(args[opt])}`;
        }
    }
    return url;
}

// TODO: make accept multiple arguments
async function query(args) {
    const url = makeUrl(args);
    if (cache[url] && Date.now() - cache[url].ts < globals.cache_period)
        return cache[url].value;
    else
        return await fetchNews(url);
}


async function fetchNews(url) {
    url = makeUrl(url);
    function toFeed(resp) {
        return resp.map(a => {
            return {
                meta: {
                    date: a.date * 1000,
                    title: a.title,
                    link: a.url
                },
                text: a.title
            };
        });
    }
    try {
        const res = await request(url);
        const ret = toFeed(JSON.parse(res));
        cache[url] = {
            ts: Date.now(),
            value: ret,
        };
        return ret;
    } catch (e) {
        console.error(e);
        throw e;
    }
}

module.exports = {
    query, preCache, fetchNews, makeUrl,
    resetCache: () => cache = { },
};
