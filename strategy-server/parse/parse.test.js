const parse = require("./parse");

it("handles mathematical expressions", async () => {
    const v = await parse("1 2 + 3 * 4 / 0 >");
    expect(v.bool).toBe(true);
});

it("checks prices", async () => {
    const v = await parse("now \"aapl\" price");
    expect(v.bool).toBe(true);
    expect(isNan(v.state.stack[v.state.stack.length - 1])).toBe(false);
});
