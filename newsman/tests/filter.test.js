const Axios = require('axios');
const { port } = require('./prepare');

let api;

beforeAll(() => {
    api = Axios.create({ baseURL: `http://localhost:${port}`, timeout: 5000 });
});

it('filters only publishers', async () => {
    const resp = await api.get("/filter?start=0&publisher=cnn");
    expect(resp.data).toBeDefined();
    expect(resp.data.length).toBeGreaterThan(0);
    resp.data.forEach(article => expect(article.source).toBe("cnn"));
});

it('filters out publishers', async () => {
    const resp = await api.get("/filter?start=0&exclude_publisher=cnn");
    const list1 = resp.data;
    expect(list1).toBeDefined();
    expect(list1.length).toBeGreaterThan(0);
    list1.forEach(article => expect(article.source).not.toBe("cnn"));

    // the inclusion list and the exclusion list have no overlap
    const resp2 = await api.get("/filter?start=0&publisher=cnn");
    const list2 = resp2.data;
    list2.forEach(article => expect(list1.find(a2 => a2.url === article.url)).toBe(undefined));
    list1.forEach(article => expect(list2.find(a2 => a2.url === article.url)).toBe(undefined));
});

it('filters only categories', async () => {
    const resp = await api.get("/filter?start=0&category=paper");
    expect(resp.data).toBeDefined();
    expect(resp.data.length).toBeGreaterThan(0);
    // simple test: just making sure cnn does not appear in "paper"
    resp.data.forEach(article => expect(article.source).not.toBe("cnn"));
    // at least one article is from the wsj
    const wsj = resp.data.find(article => article.source === "wsj");
    expect(wsj).toBeDefined();
});

it('filters out categories', async () => {
    const resp = await api.get("/filter?start=0&exclude_category=paper");
    const list1 = resp.data;
    expect(list1).toBeDefined();
    expect(list1.length).toBeGreaterThan(0);
    // simple test: just making sure nytimes does not appear
    list1.forEach(article => expect(article.source).not.toBe("nytimes"));

    // the inclusion list and the exclusion list have no overlap
    const resp2 = await api.get("/filter?start=0&category=paper");
    const list2 = resp2.data;
    list2.forEach(article => expect(list1.find(a2 => a2.url === article.url)).toBe(undefined));
    list1.forEach(article => expect(list2.find(a2 => a2.url === article.url)).toBe(undefined));
});

it('filters topics', async () => {
    const resp1 = await api.get("/filter?start=0&topic=media");
    expect(resp1.data).toBeDefined();
    // very simple test: just expect to get results back
    expect(resp1.data.length).toBeGreaterThan(0);

    const resp2 = await api.get("/filter?start=0&exclude_topic=media");
    expect(resp2.data).toBeDefined();
    // very simple test: just expect to get results back
    expect(resp2.data.length).toBeGreaterThan(0);

    // the two lists might have overlaps, and that's ok
});
