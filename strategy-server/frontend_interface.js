const request = require("request");
const globals = require("./globals");
const db = require("./db");


// for now its email


function notifyUser(userId, title, message, actions, strategyId){

    request.post({
        url:     `${globals.frontend_interface_url}/user/notify/?internal_origin=strategy`,
        json: { userId, title, message, data: { actions, strategyId }}
    }, function (error, response, body) {
        if (error) console.error(error);
    });
}

function myRobotAddArticle(symbol, symbolType, link, text, source) {
    const domain = url => url.match(/https?:\/\/([^/]+)\/\S+/)[1] || url;

    db.queryProm("INSERT IGNORE INTO articleTrainingQueue (symbol, symbolType, link, text, source) VALUES ?", [
        [ [ symbol, symbolType, link, text, source || domain(link) ] ]
    ]);
}

module.exports = {
    notifyUser,
    myRobot: {
        addArticle: myRobotAddArticle,
    },
};
