const tokenizer = require("./tokenizer");
const { forestToCond, syntaxForest } = require("./lexing");


// apply all optimizations to the given condition
module.exports = async function optimize(cond) {
    let expr = cond;
    try {
        console.log("optimizing:", cond);
        let p = null, expr = await forestToCond(await syntaxForest(cond));

        let tries = 0;
        while (p != expr && tries < 32) {
            console.log("optimized expression:", expr);
            p = expr;
            expr = await forestToCond(await syntaxForest(expr));
            tries++;
        }
        return expr;
    } catch (e) {
        console.log("optimize error", e);
        return expr;
    }
}
