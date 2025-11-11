

const db = require("../db")
db.begin();
const parse = require("../parse/parse");
const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
    prompt: "> "
});

rl.prompt();
rl.on('line', async line => {
    const ret = await parse(line);
    console.log(ret);
    console.log("bool: ", ret.bool);
    console.log("stack: ", ret.state.stack);
    console.log("resolutions", ret.state.resolutions.length);
    console.log("top:", ret.state.stack[ret.state.stack.length - 1]);
    ret.state.resolutions.forEach(r =>
        console.dir(r.resources)
    );
    rl.prompt();
});
