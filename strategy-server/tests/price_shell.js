
const prices = require("../data/pricing");
const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
    prompt: "> "
});

rl.prompt();
rl.on("line", async line => {
    let tokens = line.split(' ');
    if (tokens.length == 1) {
        if (tokens[0][0] == '_')
            prices.historicData(tokens[0].substring(1)).then(console.log);
        else
            prices.quote(tokens[0]).then(console.log);
    }
    else if (tokens.length == 2)
        prices.historicQuote(tokens[0], tokens[1]).then(console.log)
    rl.prompt();
});
