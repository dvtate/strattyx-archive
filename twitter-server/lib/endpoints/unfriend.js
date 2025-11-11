const debug = require("debug")("twit:unfriend");
const db = require("../db");
const { twitHomeTimeline } = require("../twit");

const DISABLE_UNFRIEND = true;

async function unfriend(userList) {
    if (typeof (userList) === "string")
        return unfriendOne(userList);

    const response = [];
    for (const u of userList)
        response.push(await unfriendOne(u));
    return response;
}

async function unfriendOne(username) {
    try {
        // unfollow that user
        if (!DISABLE_UNFRIEND) {
            // commented out to avoid account suspension
            const unfollow = await twitHomeTimeline.post(
                "friendships/destroy",
                { screen_name: username }
            );
            const { name, id_str } = unfollow.data;
            debug("Unfollow %s (%s/%s)", username, name, id_str);
        }

        // remove user from tracking table only if type=follow
        const checkDelete = await db.queryProm(
            `DELETE FROM twitterUserTrackers WHERE username=? AND followType='follow'`,
            [username]
        );
        if (checkDelete instanceof Error) throw checkDelete;
        return username;
    } catch (e) {
        debug("unfriendOne:", e);
    }
}

module.exports = { unfriend };
