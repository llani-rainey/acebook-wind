import createFetchMock from "vitest-fetch-mock";
import { describe, expect, vi } from "vitest";

import {
  getComments,
  createComment,
  updateComment,
  deleteComment,
  toggleCommentLike,
} from "../../src/services/comments";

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

  describe("updateComment", () => {
    test("sends a PATCH request with the token and new body as JSON", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ message: "Comment updated", comment: {}, token: "newToken" }),
        { status: 200 }
      );

      await updateComment("testToken", "post123", "c1", "Edited");

      const [url, options] = fetch.mock.lastCall;
      expect(url).toEqual(`${BACKEND_URL}/posts/post123/comments/c1`);
      expect(options.method).toEqual("PATCH");
      expect(options.headers["Authorization"]).toEqual("Bearer testToken");
      expect(options.headers["Content-Type"]).toEqual("application/json");
      expect(JSON.parse(options.body)).toEqual({ body: "Edited" });
    });

    test("rejects with the server's message if the status is not 200", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ message: "You can only change your own comments" }),
        { status: 403 }
      );

      await expect(updateComment("testToken", "post123", "c1", "x")).rejects.toThrow(
        "You can only change your own comments"
      );
    });
  });

  describe("deleteComment", () => {
    test("sends a DELETE request with the token", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ message: "Comment deleted", token: "newToken" }),
        { status: 200 }
      );

      await deleteComment("testToken", "post123", "c1");

      const [url, options] = fetch.mock.lastCall;
      expect(url).toEqual(`${BACKEND_URL}/posts/post123/comments/c1`);
      expect(options.method).toEqual("DELETE");
      expect(options.headers["Authorization"]).toEqual("Bearer testToken");
    });

    test("rejects with the server's message if the status is not 200", async () => {
      fetch.mockResponseOnce(JSON.stringify({ message: "Comment not found" }), {
        status: 404,
      });

      await expect(deleteComment("testToken", "post123", "c1")).rejects.toThrow(
        "Comment not found"
      );
    });
  });

  describe("toggleCommentLike", () => {
    test("sends a PATCH request to the comment's like endpoint with the token", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ comment: { _id: "c1", likes: ["me"] }, token: "newToken" }),
        { status: 200 },
      );

      const data = await toggleCommentLike("testToken", "post123", "c1");

      const [url, options] = fetch.mock.lastCall;
      expect(url).toEqual(`${BACKEND_URL}/posts/post123/comments/c1/like`);
      expect(options.method).toEqual("PATCH");
      expect(options.headers["Authorization"]).toEqual("Bearer testToken");
      expect(data.comment.likes).toEqual(["me"]);
    });

    test("rejects with the backend's message if the status is not 200", async () => {
      fetch.mockResponseOnce(JSON.stringify({ message: "Comment not found" }), {
        status: 404,
      });

      await expect(toggleCommentLike("testToken", "post123", "c1")).rejects.toThrow(
        "Comment not found",
      );
    });

    test("rejects with a fallback message when the response has no message", async () => {
      fetch.mockResponseOnce("", { status: 500 });

      await expect(toggleCommentLike("testToken", "post123", "c1")).rejects.toThrow(
        "Unable to like comment",
      );
    });
  });
});
