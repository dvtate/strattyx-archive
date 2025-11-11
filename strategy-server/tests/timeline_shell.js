

const parse = require("../parse/timeline_parse");
const readline = require("readline");
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
    prompt: "> "
});
const period = [ Date.now() - 7 * 24 * 60 * 60 * 1000, Date.now() ];
rl.prompt();
rl.on('line', async line => {
    const ret = await parse(line, period);
    console.log("ret: ", ret.bool);
    console.log("stack: ", ret.state.stack);
    console.log("state: ", ret.state);
    rl.prompt();
});
