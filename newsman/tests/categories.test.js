const Axios = require('axios');
const { port } = require('./prepare');
const api = Axios.create({ baseURL: `http://localhost:${port}`, timeout: 5000 });

it('lists categories', async () => {
    const resp = await api.get("/categories");
    expect(resp.data).toBeDefined();
    expect(resp.data.length).toBeGreaterThan(0);
    resp.data.forEach(topic => {
        expect(typeof topic).toBe("string");
        expect(topic.length).toBeGreaterThan(0);
    });
    resp.data.sort().forEach((s, idx, list) => expect(s).not.toBe(list[idx + 1]));
});
