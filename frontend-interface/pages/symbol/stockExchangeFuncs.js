const oneHour = 1000 * 60 * 60;
const oneDay = oneHour * 24;

const getLastUSStockExchangeEvent = (date) => {
    const now = date || new Date();

    // NY is 4 hours behind UTC, and we'll to all calculations as UTC
    // so we have to move the date object to 4 hours behind (move NY to UTC)
    now.setTime(now.getTime() - oneHour * 4);

    if (now.getUTCDay() === 1 && (now.getUTCHours() < 9 || (now.getUTCHours() === 9 && now.getUTCMinutes() < 30))) {
        // monday before market open, let's go back two days and handle saturday next
        now.setTime(now.getTime() - 2 * oneDay);
    }
    if (now.getUTCDay() === 0 || now.getUTCDay() === 6) {
        // sunday or saturday, market is closed
        // go back to Friday 16h in two steps:

        // go to 16h
        now.setUTCHours(16, 0, 0, 0);
        // go to the day before if saturday, or 2 days ago if sunday, to get to friday
        now.setTime(now.getTime() - oneDay * (now.getUTCDay() === 0 ? 2 : 1));
        return now
    }

    if (now.getUTCHours() < 9 || (now.getUTCHours() === 9 && now.getUTCMinutes() < 30)) {
        // monday - friday, before market opened, go back to previous day 16h
        now.setUTCHours(-8, 0, 0, 0);
        return now
    }

    if (now.getUTCHours() < 16) {
        // during market hours
        // go to 9:30 am, market open
        now.setUTCHours(9, 30, 0, 0);
        return now
    }

    // only possibility now is after market closed, in a trading day
    // go to 16h
    now.setUTCHours(16, 0, 0, 0);
    return now
}

module.exports = {
    getLastUSStockExchangeEvent
}
