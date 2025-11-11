const chron = require("./");

it("starts a cycle of chron", async () => {
    const timeoutHandler = chron();
    expect(timeoutHandler).toBeDefined();
    clearTimeout(timeoutHandler);
});
