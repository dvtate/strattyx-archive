const axios = require('axios');
const globals = require('../lib/globals');

const parallel = 3;

//getList(process.argv.slice(2));
// getList("barackobama,BBCworld,breakingweather,business,cnn,Forbes,nasa,nytimes,Reuters,snowden,TheEconomist,twitter,washingtonpost,wsj,youtube"
//     .split(','));
getList("PMHoncharuk vonderleyen ZelenskyyUa DuskoMarkovicCG ZuzanaCaputova zeteam_official Skvernelis_S VDancila_PM GitanasNauseda valstsgriba AlbGov GiuseppeConteIT"
    .split(' '));


async function getList(usernames) {
    const list = usernames.map((username) => ({
        username,
        promise: null,
        isFulfilled: false,
    }));

    while (list.find(o => !o.isFulfilled)) {
        const batch = list.filter(o => Boolean(o.promise) && !o.isFulfilled).map(o => o.promise);
        while (batch.length < parallel) {
            const next = list.find(o => !o.promise);
            if (!next) break;
            next.promise = getOne(next.username).then(() => next.isFulfilled = true)
            batch.push(next.promise);
        }
        await Promise.race(batch);
    }
}

function getOne(username) {
    console.log("Submit request for %s", username);
    return axios.post(
        `http://localhost:${globals.port}/invoke/realtime`,
        { arguments: { username } }
    )
        .then(resp => console.log("%s: %d posts", username, resp.data.length))
        .catch(err => console.error(err.response ? err.response.data || err.response : err));
}
