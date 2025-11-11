const { getLastUSStockExchangeEvent } = require("./stockExchangeFuncs");

const convertEST2UTC = (d) => d.setTime(d.getTime() + 1000 * 60 * 60 * 4);

it("Calculates stock exchange event of now", async () => {
    const event = getLastUSStockExchangeEvent();
    expect(event).toBeDefined();
    expect(event instanceof Date).toBeTruthy();
    expect(event <= new Date()).toBeTruthy(); // before now, for sure
});

it("Calculates stock exchange event on Tuesday 9am", async () => {
    const date = new Date(Date.UTC(2019, 6, 16, 9, 0));
    convertEST2UTC(date); // goes to UTC time for the test
    const event = getLastUSStockExchangeEvent(date);
    expect(event.toISOString()).toBe("2019-07-15T16:00:00.000Z"); // previous day, 16h
});

it("Calculates stock exchange event on Tuesday 3pm", async () => {
    const date = new Date(Date.UTC(2019, 6, 16, 15, 0));
    convertEST2UTC(date);
    const event = getLastUSStockExchangeEvent(date);
    expect(event.toISOString()).toBe("2019-07-16T09:30:00.000Z"); // same day, 9:30
});

it("Calculates stock exchange event on Tuesday 9:35am", async () => {
    const date = new Date(Date.UTC(2019, 6, 16, 9, 35));
    convertEST2UTC(date);
    const event = getLastUSStockExchangeEvent(date);
    expect(event.toISOString()).toBe("2019-07-16T09:30:00.000Z"); // same day, 9:30
});

it("Calculates stock exchange event on Tuesday 9:30am", async () => {
    const date = new Date(Date.UTC(2019, 6, 16, 9, 30));
    convertEST2UTC(date);
    const event = getLastUSStockExchangeEvent(date);
    expect(event.toISOString()).toBe("2019-07-16T09:30:00.000Z"); // exact same time
});

it("Calculates stock exchange event on Friday 4pm", async () => {
    const date = new Date(Date.UTC(2019, 6, 12, 16, 0));
    convertEST2UTC(date);
    const event = getLastUSStockExchangeEvent(date);
    expect(event.toISOString()).toBe("2019-07-12T16:00:00.000Z"); // exact same time
});

it("Calculates stock exchange event on Tuesday 8pm", async () => {
    const date = new Date(Date.UTC(2019, 6, 16, 20, 0));
    convertEST2UTC(date);
    const event = getLastUSStockExchangeEvent(date);
    expect(event.toISOString()).toBe("2019-07-16T16:00:00.000Z"); // same day, 16h
});

it("Calculates stock exchange event on Monday 8am", async () => {
    const date = new Date(Date.UTC(2019, 6, 15, 8, 0));
    convertEST2UTC(date);
    const event = getLastUSStockExchangeEvent(date);
    expect(event.toISOString()).toBe("2019-07-12T16:00:00.000Z"); // previous Friday, 16h
});

it("Calculates stock exchange event on Monday 9:29am", async () => {
    const date = new Date(Date.UTC(2019, 6, 15, 9, 29));
    convertEST2UTC(date);
    const event = getLastUSStockExchangeEvent(date);
    expect(event.toISOString()).toBe("2019-07-12T16:00:00.000Z"); // previous Friday, 16h
});

it("Calculates stock exchange event on Sunday", async () => {
    const date = new Date(Date.UTC(2019, 6, 14, 12, 0));
    convertEST2UTC(date);
    const event = getLastUSStockExchangeEvent(date);
    expect(event.toISOString()).toBe("2019-07-12T16:00:00.000Z"); // previous Friday, 16h
});

it("Calculates stock exchange event on Saturday", async () => {
    const date = new Date(Date.UTC(2019, 6, 13, 20, 0));
    convertEST2UTC(date);
    const event = getLastUSStockExchangeEvent(date);
    expect(event.toISOString()).toBe("2019-07-12T16:00:00.000Z"); // previous Friday, 16h
});

it("Calculates stock exchange event on Saturday at midnight", async () => {
    const date = new Date(Date.UTC(2019, 6, 13, 0, 0));
    convertEST2UTC(date);
    const event = getLastUSStockExchangeEvent(date);
    expect(event.toISOString()).toBe("2019-07-12T16:00:00.000Z"); // previous Friday, 16h
});
