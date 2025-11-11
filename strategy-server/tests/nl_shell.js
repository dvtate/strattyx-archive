const toNl = require("../parse/to_nl");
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
    console.log(await toNl(line));
    rl.prompt();
});
