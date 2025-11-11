const Axios = require('axios');
const { port } = require('./prepare');
const api = Axios.create({ baseURL: `http://localhost:${port}`, timeout: 5000 });

it('lists publishers', async () => {
    const resp = await api.get("/publishers");
    expect(resp.data).toBeDefined();
    expect(typeof resp.data).toBe("object");
    expect(Object.keys(resp.data).length).toBeGreaterThan(0);
    Object.keys(resp.data).forEach(topic => {
        expect(topic.length).toBeGreaterThan(0);
        expect(resp.data[topic]).toBeDefined();
        expect(typeof resp.data[topic]).toBe("string")
        expect(resp.data[topic].length).toBeGreaterThan(0);
    });
    Object.keys(resp.data).sort().forEach((s, idx, list) => expect(s).not.toBe(list[idx + 1]));
});
