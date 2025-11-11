const cp = require("child_process");


let cache = {

};



// no need to pre-cache news articles because they shouldn't change and likely
// won't be used again

module.exports.resetCache = () => cache = {};

// calls python script
module.exports.scrapeArticle = async (url, nlp) =>
    new Promise((resolve, reject) => {

        if (cache[url] && (!nlp || cache[url].summary))
            return resolve(cache[url]);

        // in future remove -W ignore, my machine is just weird bad
        cp.exec(
            `python3 -W ignore ./data/scrape_article.py ${JSON.stringify(url)} ${nlp ? 1 : 0}`,
            (error, stdout, stderr) => {
                if (error)
                    reject(error, stderr);
                else {
                    //console.log(stdout)
                    const ret = JSON.parse(stdout);
                    cache[url] = ret;
                    //console.log(ret);
                    resolve(ret);
                }
                if (stderr)
                    console.error(stderr);
        });
    });

//
module.exports.scrapeFeed = async (feed, to_get) => {
    const need_nlp = (to_get == "summary" || to_get == "keywords");
    if (!(feed instanceof Array)) {
        console.error(`invalid type ${typeof feed} passed to scrapeFeed (${feed})`);
        return [];
    }
    let feed_proms = feed.map(async f => {
        let parsed = await module.exports.scrapeArticle(f.meta.link, need_nlp);
        if (!parsed)
            return null;
        if (!f.meta.date)
            f.meta.date = parsed.date;
        if (!f.meta.description && need_nlp)
            f.meta.description = parsed.summary;

        return {
            meta: f.meta,
            text: parsed[to_get], // what if it's keywords... ??
        };
    });
    // remove null elements
    return (await Promise.all(feed_proms)).filter(a => !!a);
};


/*
//
module.exports.scrapeFeed = async function(feed, field) {
    return new Promise((resolve, reject) => {
        if (!(feed instanceof Array)) {
            console.error("invalid type passed to scrapeFeed");
            return resolve([]);
        }
        if (!feed.length)
            return resolve([]);


        const needNlp = field == "summary" || field == "keywords";
        const urls = feed.map(a => a.meta.link);

        // in future remove -W ignore, my machine is just weird bad
        require("child_process").exec(
            `python -W ignore ./data/scrape.py ${needNlp ? 1 : 0} ${JSON.stringify(JSON.stringify(urls))}`,
            (error, stdout, stderr) => {
                if (error)
                    reject(error);
                else {
                    //console.log(stdout)
                    const p = JSON.parse(stdout);

                    resolve(feed.map((a, i) => {

                        if (!a.meta.date)
                            a.meta.date = p[i].date;
                        if (!a.meta.description && needNlp)
                            a.meta.description = p[i].summary;

                        return {
                            meta: a.meta,
                            text: p[i][field],
                        };
                    }));
                }
                if (stderr)
                    console.error(stderr);
        });
    });
}
*/
