import request from "supertest";
import { createApp } from "../src/app";

describe("GET /health", () => {
  it("returns 200 with json status", async () => {
    const app = createApp();
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/application\/json/);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("does not expose x-powered-by", async () => {
    const app = createApp();
    const res = await request(app).get("/health");

    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});
