const fs = require('fs');

const config = fs.readFileSync("config.py", { encoding: "utf8" });
const lines = config.split(/\n+/);
const portLine = lines.find(line => line.match(/^http_port/));
if (!portLine) throw "Could not find line that starts with http_port in config.py";
const portMatch = portLine.match(/^http_port\s*=\s*(\d+)/);
if (!portMatch) throw "Could not parse http_port=\\d+ line in config.py";

module.exports.port = portMatch[1];
