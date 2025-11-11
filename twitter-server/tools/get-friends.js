const { twitHomeTimeline } = require('../lib/twit');
const { twitter_auth_hometimeline } = require('../lib/globals');

async function getFriends() {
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
        return friends.data.users.map(f => ({
            id: f.id,
            name: f.name,
            screen_name: f.screen_name,
            following: f.following,
            live_following: f.live_following
        }));
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

getFriends().then(friends => console.log(friends));
