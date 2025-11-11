const request = require("request-promise-native");
const db = require("../db");
const { invoke_cache_ttl } = require("../globals");
const cache = {};
const cacheSemaphore = {};

//
const realtime = async (req, res) => {
    if (!req.params.extensionId)
        return res.status(400).send("missing extensionId");
    if (!req.body || typeof req.body != "object" || !Object.keys(req.body).length)
        return res.status(400).send("missing body");

    const stack = req.body.stack;
    if (!stack)
        return res.status(400).send("missing stack");
    const flatStack = JSON.stringify(stack);
    const stackHash = crypto.createHash('md5').update(flatStack).digest('base64'); // using md5 because it's light (no security implications)
    const hit = cache[stackHash];
    if (hit && hit.ts > Date.now() - invoke_cache_ttl) {
        return res.send(cache[stackHash].resp);
    }

    return getExtensionResponse(req.params.extensionId, stack, stackHash)
        .then(resp => {
            if (resp) {
                res.send(resp)
            } else {
                res.status(500).send("Error connecting to extension")
            }
        })
        .catch(e => {
            res.status(500).send(e.message)
        });
}

/**
 * Returns a promise of a response. If there is already a promise pending for the
 * same request (stackHash), it will just return that same promise, therefore when
 * the promise is resolved all threads will unblock and receive the same response.
 *
 * @param {string} extensionId
 * @param {object} stack
 * @param {string} stackHash signature of the stack (implemented here as md5)
 *
 * @return {Promise<object>} always returns a promise
 */
const getExtensionResponse = (extensionId, stack, stackHash) => {
    if (cacheSemaphore[stackHash]) return cacheSemaphore[stackHash];
    // This part of the code will not be entered twice at the same time for the same stack.
    // Race conditions should not happen since the event loop has no reason to yield the
    // exeution of the code between the check above (if (cacheSemaphore[key])) and the
    // setting of the cache below (cacheSemaphore[stackHash] = p).

    let resolve;
    let reject;
    const p = new Promise((res, rej) => { resolve = res, reject = rej }); // create a promise
    cacheSemaphore[stackHash] = p; // puts the promise in the cache semaphore, so that consecutive
    // requests will just get this same promise back.

    return db.queryProm(
        "SELECT uri, parameters FROM extensions WHERE extensionId=?;",
        [extensionId], true)
        .then(extension => {
            if (extension instanceof Error) {
                delete cacheSemaphore[stackHash];
                reject(extension);
                return p;
            }

            extension = extension[0];
            if (!extension) {
                delete cacheSemaphore[stackHash];
                reject(new Error("extension not found"));
                return p;
            }

            const params = JSON.parse(extension.parameters);

            // convert body
            const ext_body = { arguments: {} };
            for (const param in params)
                ext_body.arguments[param] = stack.pop();

            try {
                return request(extension.uri + "/invoke/realtime", {
                    method: "POST",
                    json: ext_body,
                }).then(resp => {
                    cache[stackHash] = {
                        ts: Date.now(),
                        resp,
                    }
                    delete cacheSemaphore[stackHash];
                    resolve(resp);
                    return p;
                }).catch(e => {
                    delete cacheSemaphore[stackHash];
                    reject(e);
                    return p;
                });
            } catch (e) {
                console.error(e);
                delete cacheSemaphore[stackHash];
                reject(e);
                return p;
            }
        });
};


//
const timeline = async (req, res) => {
    if (!req.params.extensionId)
        return res.status(400).send("missing extensionId");
    if (!req.body || typeof req.body != "object" || !Object.keys(req.body).length)
        return res.status(400).send("missing body");
    console.log("body:", req.body);
    //
    let extension = await db.queryProm(
        "SELECT uri, parameters FROM extensions WHERE extensionId=?;",
        [req.params.extensionId], true);

    if (extension instanceof Error)
        return res.status(500).send("db error");

    extension = extension[0];

    if (!extension)
        return res.status(404).send("extension not found");

    //
    const params = JSON.parse(extension.parameters);

    function tlUseDates(tl) {
        let ret = {};
        for (const ts in tl) {
            try {
                const d = new Date(ts);
                ret[d] = tl[ts];
            } catch (e) {
                ret[ts] = tl[ts];
            }
        }
        return ret;
    }

    function tlUseTs(tl) {
        const ret = {};
        for (const d in tl) {
            const ts = Date.parse(d);
            if (isNaN(ts))
                ret[d] = tl[d];
            else
                ret[ts] = tl[d];
        }
        return ret;
    }

    // convert body
    let ext_body = { arguments: {} };
    for (const param in params)
        ext_body.arguments[param] = req.body.stack.pop();

    ext_body.period = req.body.period;
    try { // relative dating
        ext_body.period[0] = new Date(ext_body.period[0]);
        ext_body.period[1] = new Date(ext_body.period[1]);
    } catch (e) { }

    try {
        const resp = await request(extension.uri + "/invoke/timeline", {
            method: "POST",
            json: ext_body,
        });
        //resp = JSON.parse(resp);
        console.log(resp);

        // we want absolute dates
        const absDateTimeline = {};

        // convert to timestamps
        resp.timeline = tlUseTs(resp.timeline);

        // explicitly set type to value (should we allow extensions to use "range"?)
        for (const k in resp.timeline) {
            resp.timeline[k].type = resp.timeline[k].type || "value";
        }

        res.send(resp);

    } catch (e) {
        console.error(e);
        res.status(500).send(e);
    }
};

module.exports = {
    realtime, timeline
};
