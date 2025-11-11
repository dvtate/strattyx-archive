const api = require('supertest')(require("./"));

it("returns CORS headers", async () => {
    const origin = "www.strattyw.work";
    const res = await api.options("/user/password/test/reset")
        .set("Origin", origin);
    expect(res.status).toBe(204);

    const headers = ", " + res.headers["access-control-allow-headers"] + ",";
    expect(headers).toContain(", Content-Type,");
    expect(headers).toContain(", Authorization,");

    const methods = ", " + res.headers["access-control-allow-methods"] + ",";
    expect(methods).toContain(", GET,");
    expect(methods).toContain(", POST,");
    expect(methods).toContain(", PUT,");
    expect(methods).toContain(", OPTIONS,");

    expect(res.headers["access-control-allow-origin"]).toBe(origin);
});

it("redirects to Strattyx", async () => {
    const res = await api.get("/");
    expect(res.text).toBe("Found. Redirecting to https://www.strattyx.com");
});

it("returns 404 for invalid address", async () => {
    const res = await api.get("/xxxxxxxxx");
    expect(res.status).toBe(404);
});
