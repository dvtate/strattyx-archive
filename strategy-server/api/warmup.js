
const db = require("../db");
const lex = require("../parse/lexing");
const tokenize = require("../parse/tokenizer");

const pp = require("../parse/preprocessor");
const optimize = require("../parse/optimize_condition");

async function checkUsage(cond, strategy) {

    // returns a list of argument tokens passed to occurances of <cmd> in <tree>
    function treeFindUsage(tree, cmd) {
        return (function dfs(tree) {
            if (tree.token == cmd)
                return tree.args.map(t => t.token);
            else if (!tree.args || !tree.args.length)
                return [];
            else
                return tree.args.map(t => dfs(t)).reduce((a, b) => 
                    a.concat(b && b.length ? [ b ] : []), []);
        })(tree);
    }

    const tokens = tokenize(cond);

    // record extension usage if condition has any
    if (tokens.includes("ext")) {
        let forest = await lex.syntaxForest(cond);
        forest = forest.map(t => treeFindUsage(t, "ext"));
        const extensionsUsed = forest.reduce((a, b) => 
            a.concat(b && b.length ? [ b ] : []), [])[0];
            
        // record usage in db
        const proms = extensionsUsed.map(([ ext ]) => 
            db.queryProm("INSERT INTO extensionUsage (extensionId, strategyId, userId, arguments) VALUES (?, ?, ?, ?)", [
                JSON.parse(ext[1]), strategy.strategyId, strategy.userId, ext[0],
            ], false));

        await Promise.all(proms);     
    }
    
}

module.exports.firstTime = async (req, res) => {
    if (!req.params.strategyId)
        return res.status(400).send("missing strategyId");

    const [ s ] = await db.queryProm("SELECT * FROM strategies WHERE strategyId=?;", [ req.params.strategyId ], true);
    if (!s)
        return res.status(404).send("strategy not found");

    let buyCondition = pp.rt(s.buyCondition, s), 
        sellCondition = pp.rt(s.sellCondition, s);

    // register extension usage
    await checkUsage(buyCondition, s);
    await checkUsage(sellCondition, s);

    buyCondition = await optimize(buyCondition);
    sellCondition = await optimize(sellCondition);

    await db.queryProm("UPDATE strategies SET buyCondition=?, sellCondition=? WHERE strategyId=?", [
        buyCondition, sellCondition, s.strategyId
    ], false);

    res.send("ready");
};

module.exports.refresh = async (req, res) => {
    if (!req.params.strategyId)
        return res.status(400).send("missing strategyId");

    const [ s ] = await db.queryProm("SELECT * FROM strategies WHERE strategyId=?;", [ req.params.strategyId ], true);
    if (!s)
        return res.status(404).send("strategy not found");

    let buyCondition = pp.rt(s.buyCondition, s), 
        sellCondition = pp.rt(s.sellCondition, s);

    buyCondition = await optimize(buyCondition);
    sellCondition = await optimize(sellCondition);

    await db.queryProm("UPDATE strategies SET buyCondition=?, sellCondition=? WHERE strategyId=?", [
        buyCondition, sellCondition, s.strategyId
    ], false);

    res.send("ready");
};
