const app = require("../../app");
const request = require("supertest");
const { generateToken } = require("../../lib/token");

const token = generateToken(1);

global.fetch = vi.fn();

const testArticles = [
  {
    source: { id: null, name: "test source name 1" },
    author: "test author 1",
    title: "test title 1",
    description: "test desc 1",
    url: "test url 1",
    urlToImage: "test img url 1",
    publishedAt: "test date 1",
    content: "test content 1",
  },
  {
    source: { id: null, name: "test source name 2" },
    author: "test author 2",
    title: "test title 2",
    description: "test desc 2",
    url: "test url 2",
    urlToImage: "test img url 2",
    publishedAt: "test date 2",
    content: "test content 2",
  },
];

global.fetch.mockResolvedValue({
  ok: true,
  status: 200,
  json: vi.fn().mockResolvedValue({
    status: "ok",
    totalResults: 3,
    articles: testArticles,
  }),
});

describe("GET /news", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("returns 200 with news articles in body", async () => {
    const response = await request(app)
      .get("/news")
      .set("Authorization", `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual(testArticles);
  });

  test("returns 502 when api returns an unsuccessful response", async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: vi.fn().mockResolvedValue({
        status: "error",
        code: "apiKeyInvalid",
        message:
          "Your API key is invalid or incorrect. Check your key, or go to https://newsapi.org to create a free API key.",
      }),
    });
    const response = await request(app)
      .get("/news")
      .set("Authorization", `Bearer ${token}`);
    expect(response.status).toBe(502);
  });

  test("returns 502 when api promise fails", async () => {
    global.fetch.mockRejectedValueOnce(new Error("Network request failed"));
    const response = await request(app)
      .get("/news")
      .set("Authorization", `Bearer ${token}`);
    expect(response.status).toBe(502);
  });

  test("missing token returns 401", async () => {
    const response = await request(app).get("/news");
    expect(response.status).toBe(401);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test("invalid token returns 401", async () => {
    const response = await request(app)
      .get("/news")
      .set("Authorization", "Bearer 100");
    expect(response.status).toBe(401);
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
