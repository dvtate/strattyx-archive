const lex = require("../parse/lexing");
const tokenizer = require("../parse/tokenizer");
const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
    prompt: "> "
});

rl.prompt();
rl.on('line', async line => {
    console.log("tokens");
    console.log(tokenizer(line));
    const ret = await lex.syntaxTree(line, true);
    console.log("syntax tree:", JSON.stringify(ret));
    const forest = await lex.syntaxForest(line);
    console.log("syntax forest:", JSON.stringify(forest));
    let p = null, expr = await lex.forestToCond(forest, true);
    while (p != expr) {
        console.log("optimized expression:", expr);
        p = expr;
        expr = await lex.forestToCond(await lex.syntaxForest(expr, true), true);
    }

    rl.prompt();
});
