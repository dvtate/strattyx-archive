const request = require('request-promise-native');
jest.mock('request-promise-native');
const globals = require("../globals");
const AlphaVantage = require("./alphavantage.js");
const av = new AlphaVantage(globals.alphavantage_key);

it("should wait 10+20 seconds retrying if API fails", async () => {
    request
        .mockReturnValueOnce('{ "Note": "too fast" }')
        .mockReturnValueOnce('{ "Note": "still too fast" }')
        .mockReturnValue('{ "good": 123 }');
    const start = Date.now()
    const result = await av.get({
        function: "TIME_SERIES_DAILY",
        symbol: "SSNLF",
        outputsize: "compact",
    });
    expect(request.mock.calls.length).toBe(3);
    expect(Date.now()).toBeGreaterThanOrEqual(start + 1000 * 30);
    expect(result.good).toBe(123);
}, 60000);

it("should have AV key", () => {
    expect(globals.alphavantage_key).toBeDefined();
    expect(globals.alphavantage_key.length).toBe(16);
});
