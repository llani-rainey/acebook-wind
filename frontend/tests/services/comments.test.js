import createFetchMock from "vitest-fetch-mock";
import { describe, expect, vi } from "vitest";

import { getComments, createComment } from "../../src/services/comments";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

createFetchMock(vi).enableMocks();

describe("comments service", () => {
  describe("getComments", () => {
    test("sends a GET request for the post's comments with the token", async () => {
      fetch.mockResponseOnce(JSON.stringify({ comments: [], token: "newToken" }), {
        status: 200,
      });

      await getComments("testToken", "post123");

      const [url, options] = fetch.mock.lastCall;
      expect(url).toEqual(`${BACKEND_URL}/posts/post123/comments`);
      expect(options.method).toEqual("GET");
      expect(options.headers["Authorization"]).toEqual("Bearer testToken");
    });

    test("rejects with an error if the status is not 200", async () => {
      fetch.mockResponseOnce(JSON.stringify({}), { status: 404 });

      await expect(getComments("testToken", "post123")).rejects.toThrow(
        "Unable to fetch comments"
      );
    });
  });

  describe("createComment", () => {
    test("sends a POST request with the token and comment body as JSON", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ message: "Comment created", comment: {}, token: "newToken" }),
        { status: 201 }
      );

      await createComment("testToken", "post123", "Nice post!");

      const [url, options] = fetch.mock.lastCall;
      expect(url).toEqual(`${BACKEND_URL}/posts/post123/comments`);
      expect(options.method).toEqual("POST");
      expect(options.headers["Authorization"]).toEqual("Bearer testToken");
      expect(options.headers["Content-Type"]).toEqual("application/json");
      expect(JSON.parse(options.body)).toEqual({ body: "Nice post!" });
    });

    test("rejects with the server's message if the status is not 201", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ message: "Comment cannot be longer than 500 characters" }),
        { status: 400 }
      );

      await expect(createComment("testToken", "post123", "x")).rejects.toThrow(
        "Comment cannot be longer than 500 characters"
      );
    });
  });
});
