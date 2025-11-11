const request = require("request-promise-native");
const globals = require("../../globals");
const db = require("../../db");
const debug = require("debug")("frontend:lang:operators");



function extensionToOperator(ext) {

    let ret = {};
    ret.title = ext.label;
    ret.subtitle = ext.subtitle;
    ret.template = ext.template;
    ret.in = 1;
    
    ret.params = JSON.parse(ext.parameters);
    const pnames = Object.keys(ret.parameters);
    ret.syntax = `${pnames.map(p => `{{${p}}}`).join(' ')
        } [] ${pnames.map(p => "~=").join(' ')} ${ext.extensionId} ext`;
    ret.category = "Extensions";
    return { [ `Extension: ${ext.label}` ] : { ret } };
}



module.exports = async (req, res) => {
    let ret;
    try {
        ret = await request(globals.strategy_server_url + "/meta");
        if (typeof ret == "string")
            ret = JSON.parse(ret);
        

        // extensions available to all users
        const default_extensions = await db.queryProm("SELECT extensionId, label, subtitle, \
    parameters, template FROM extensions WHERE extensionId < 20", [], true);
        ret = default_extensions
            .map(extensionToOperator)
            .forEach(op => ret = Object.assign(ret, op));

        res.json(ret);
    
    } catch (e) {
        
        if (ret && typeof ret != "string")
            return res.json(ret);
        res.status(500).send("failed to get operators list");
    }
};