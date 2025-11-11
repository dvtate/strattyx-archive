const db = require('../lib/db');
const { twitHomeTimeline } = require('../lib/twit');
const { twitter_auth_hometimeline } = require('../lib/globals');
const { unfriend } = require('../lib/endpoints/unfriend');

console.log("This tool is disabled because Twitter is banning accounts that unfriend too many users");
process.exit(0);

db.begin();

const argv = process.argv.slice(2);
if (argv.length === 1 && argv[0] === "all") {
    // db.queryProm("DELETE FROM twitterUserTrackers WHERE followType='stream'");
    db.queryProm("DELETE FROM twitterUserTrackers");
    getFriendsTwitter().then(unfriend).then(db.close);
} else {
    unfriend(argv).then(db.close);
    // unfriend("barackobama BBCworld breakingweather business cnn Forbes nasa nytimes Reuters snowden TheEconomist twitter washingtonpost wsj youtube"
    //     .split(' '))
    //     .then(db.close);
    // unfriend("PMHoncharuk vonderleyen ZelenskyyUa DuskoMarkovicCG ZuzanaCaputova zeteam_official Skvernelis_S VDancila_PM GitanasNauseda valstsgriba AlbGov GiuseppeConteIT"
    //     .split(' '))
    //     .then(db.close);
}

async function getFriendsDatabase() {
    const list = await db.queryProm("SELECT username FROM twitterUserTrackers WHERE followType='follow'");
    return list.map(row => row.username);
}

async function getFriendsTwitter() {
    if (!twitter_auth_hometimeline)
        return console.error("Configuration missing for the Home Timeline account");
    const { screen_name } = twitter_auth_hometimeline;
    if (!screen_name)
        return console.error("No screen_name specified in this twitter auth object.");

    try {
        const friends = await twitHomeTimeline.get(
            "friends/list",
            { count: 200, skip_status: true, screen_name }
        );
        console.log("Removing %d friends.", friends.data.users.length);
        return friends.data.users.map(f => f.screen_name);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
