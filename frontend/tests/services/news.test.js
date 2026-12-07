import createFetchMock from "vitest-fetch-mock";
import { describe, expect, test, vi } from "vitest";
import { getNews } from "../../src/services/news";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

createFetchMock(vi).enableMocks();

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

describe("news service", () => {
  describe("getNews", () => {
    test("returns an array of news articles", async () => {
      fetch.mockResponseOnce(JSON.stringify(testArticles), { status: 200 });
      const news = await getNews();
      const fetchArguments = fetch.mock.lastCall;
      const url = fetchArguments[0];
      const options = fetchArguments[1];

      expect(url).toEqual(`${BACKEND_URL}/news`);
      expect(options.method).toEqual("GET");
      expect(news).toEqual(testArticles)
    });

test("rejects with an error if the status is not 200", async () => {
  fetch.mockResponseOnce(
    JSON.stringify({ message: "Something went wrong" }),
    { status: 400 },
  );
  await expect(getNews()).rejects.toThrow("Unable to fetch news");
});

    test("includes a token with its request", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ articles: [], token: "newToken" }),
        {
          status: 200,
        },
      );

      await getNews("testToken");

      const fetchArguments = fetch.mock.lastCall;
      const url = fetchArguments[0];
      const options = fetchArguments[1];

      expect(url).toEqual(`${BACKEND_URL}/news`);
      expect(options.method).toEqual("GET");
      expect(options.headers["Authorization"]).toEqual("Bearer testToken");
    });
  });
});
