

const db = require("../../db");

module.exports = async (req, res) => { 
    const templates = await db.queryProm("SELECT templateId, title, subtitle FROM templates where templateId < 20;", [], true);
    res.json(templates);
};