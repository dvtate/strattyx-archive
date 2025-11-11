


const cmds = require("../cmds").timeline;
const lex = require("./lexing");
const optimize = require("./optimize_condition");

async function toNl(tree) {
    if (tree.type == "literal")
        return JSON.parse(tree.token);

    const c = cmds[tree.token];
    const ret = await c.nl(
        tree.args.map(t => t.token).reverse(), 
        (await Promise.all(tree.args.map(t => toNl(t)))).reverse()
    );

    return ret;

}

// convert expression to nl
async function exprToNl(expr) {
    try {
        expr = await optimize(expr);
    } catch (e) {
        console.error("exprToNl: optimze: ", e);
    }
    try {
        const syntaxForest = await lex.syntaxForest(expr);
        const convNl = syntaxForest.map(t => toNl(t));
        const nlExprs = await Promise.all(convNl);
        return nlExprs.join(' then ');
    } catch (e) {
        console.error("expr to nl failed...");
        return "unable to convert to natural language";
    }
}

module.exports = exprToNl;
