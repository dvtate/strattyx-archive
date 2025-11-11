const forever = require('forever-monitor');
const chalk = require('chalk');
const Monitor = forever.Monitor;

let procTrack, procApp;
if (process.argv.includes("track")) 
    procTrack = new Monitor('track.py',
        {
            command: 'python3',
            args: [],
            silent: true,
            killTree: true,
            minUptime: 1000,
            spinSleepTime: 1000 * 60,
        });
if (process.argv.includes("app")) 
    procApp = new Monitor('app.py',
        {
            command: 'python3',
            args: ['--no-chron'],
            silent: true,
            killTree: true,
            minUptime: 1000,
            spinSleepTime: 1000 * 60,
        });

const colors = {
    App: 'magenta',
    Track: 'yellow',
    Forever: 'white',
};
const prefix = {
    App: 'App  ',
    Track: 'Track',
    Forever: 'Main ',
}

const formatLine = (proc, data) => {
    const lines = data.toString().split(/\n/);
    const time = new Date().toISOString();
    return lines.map(l => chalk`{${colors[proc]} ${prefix[proc]} ${time} {bold ${l}}}`).join("\n");
}

if (procTrack) {
    procTrack.on("start", () => console.log(formatLine("Forever", "Starting Track")));
    procTrack.on("restart", () => console.log(formatLine("Forever", "Restarting Track: count=%d"), procTrack.times));
    procTrack.on("stdout", data => console.log(formatLine("Track", data)));
    procTrack.on("stderr", data => console.error(formatLine("Track", data)));
    procTrack.start();
    setInterval(() => procTrack.restart(), 1000 * 60 * 60 * 6);
}

if (procApp) {
    procApp.on("start", () => console.log(formatLine("Forever", "Starting App")));
    procApp.on("restart", () => console.log(formatLine("Forever", "Restarting App: count=%d"), procApp.times));
    procApp.on("stdout", data => console.log(formatLine("App", data)));
    procApp.on("stderr", data => console.error(formatLine("App", data)));
    procApp.start();
    setInterval(() => procApp.restart(), 1000 * 60 * 60 * 24 * 2);
}


