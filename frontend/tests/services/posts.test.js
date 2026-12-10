import createFetchMock from "vitest-fetch-mock";
import { describe, expect, vi } from "vitest";

import { getPosts, createPost, toggleLike, deletePost } from "../../src/services/posts";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

// Mock fetch function
createFetchMock(vi).enableMocks();

describe("posts service", () => {
	describe("getPosts", () => {
		test("includes a token with its request", async () => {
			fetch.mockResponseOnce(JSON.stringify({ posts: [], token: "newToken" }), {
				status: 200,
			});

			await getPosts("testToken");

			// This is an array of the arguments that were last passed to fetch
			const fetchArguments = fetch.mock.lastCall;
			const url = fetchArguments[0];
			const options = fetchArguments[1];

			expect(url).toEqual(`${BACKEND_URL}/posts`);
			expect(options.method).toEqual("GET");
			expect(options.headers["Authorization"]).toEqual("Bearer testToken");
		});

		test("rejects with an error if the status is not 200", async () => {
			fetch.mockResponseOnce(
				JSON.stringify({ message: "Something went wrong" }),
				{ status: 400 },
			);

			let error;
			try {
				await getPosts("testToken");
			} catch (err) {
				error = err;
			}

			// Check that an error was thrown, and that it has the right message
			expect(error).toBeDefined();
			expect(error.message).toEqual("Unable to fetch posts");
		});
	});

	describe("createPost", () => {
		test("sends a POST request with the token and message", async () => {
			fetch.mockResponseOnce(
				JSON.stringify({ message: "Post created", token: "newToken" }),
				{
					status: 201,
				},
			);

			await createPost("testToken", "my new post");

			// This is an array of the arguments that were last passed to fetch
			const fetchArguments = fetch.mock.lastCall;
			const options = fetchArguments[1];

			expect(options.method).toEqual("POST");
			expect(options.headers["Authorization"]).toEqual("Bearer testToken");
			expect(options.method).toEqual("POST");
			expect(options.headers["Authorization"]).toEqual("Bearer testToken");
			expect(options.body).toBeInstanceOf(FormData);
			expect(options.body.get("message")).toEqual("my new post");
		});

		test("rejects with the API's message if the status is not 201", async () => {
			fetch.mockResponseOnce(
				JSON.stringify({ message: "Something went wrong" }),
				{
					status: 400,
				},
			);

			let error;
			try {
				await createPost("testToken", "my new post");
			} catch (err) {
				error = err;
			}

			expect(error).toBeDefined();
			expect(error.message).toEqual("Something went wrong");
		});

		test("rejects with a fallback message if the API sends no message", async () => {
			fetch.mockResponseOnce("", { status: 500 });

			let error;
			try {
				await createPost("testToken", "my new post");
			} catch (err) {
				error = err;
			}

			expect(error.message).toEqual("Unable to create post, please try again");
		});

		test("rejects with a friendly message if the server is down", async () => {
			fetch.mockRejectOnce(new Error("Failed to fetch"));

			let error;
			try {
				await createPost("testToken", "my new post");
			} catch (err) {
				error = err;
			}

			expect(error.message).toEqual("Something went wrong, please try again");
		});
		});

	describe("toggleLike", () => {
		test("sends a PATCH request to the like endpoint with the token", async () => {
			fetch.mockResponseOnce(
				JSON.stringify({
					post: { _id: "post123", likes: [] },
					token: "newToken",
				}),
				{ status: 200 },
			);

			await toggleLike("testToken", "post123");

			const fetchArguments = fetch.mock.lastCall;
			const url = fetchArguments[0];
			const options = fetchArguments[1];

			expect(url).toEqual(`${BACKEND_URL}/posts/post123/like`);
			expect(options.method).toEqual("PATCH");
			expect(options.headers["Authorization"]).toEqual("Bearer testToken");
		});

		test("returns the updated post and the new token", async () => {
			const updatedPost = { _id: "post123", likes: ["user1"] };

			fetch.mockResponseOnce(
				JSON.stringify({ post: updatedPost, token: "newToken" }),
				{ status: 200 },
			);

			const data = await toggleLike("testToken", "post123");

			expect(data.post).toEqual(updatedPost);
			expect(data.token).toEqual("newToken");
		});

		test("rejects with an error if the status is not 200", async () => {
			fetch.mockResponseOnce(
				JSON.stringify({ message: "Post could not be found" }),
				{ status: 404 },
			);

			let error;
			try {
				await toggleLike("testToken", "post123");
			} catch (err) {
				error = err;
			}

			expect(error).toBeDefined();
			expect(error.message).toEqual("Unable to like post");
		});
	});

	describe("deletePost", () => {
		test("sends a DELETE request to /posts/:id with the token", async () => {
			fetch.mockResponseOnce(
				JSON.stringify({ message: "Post deleted", token: "newToken" }),
				{ status: 200 },
			);

			await deletePost("testToken", "post123"); // under the hood this is the fetch

			// The fake fetch noted down the two arguments deletePost passed it, as an array:
			// fetchArguments = [
			//   "http://localhost:3000/posts/post123",                                  ← [0] the URL
			//   { method: "DELETE", headers: { Authorization: "Bearer testToken" } },   ← [1] requestOptions
			// ]
			const fetchArguments = fetch.mock.lastCall;
			const url = fetchArguments[0]; // "http://localhost:3000/posts/post123"
			const options = fetchArguments[1]; // { method: "DELETE", headers: { Authorization: "Bearer testToken" } }

			expect(url).toEqual(`${BACKEND_URL}/posts/post123`);
			expect(options.method).toEqual("DELETE");
			expect(options.headers["Authorization"]).toEqual("Bearer testToken");
		});

		test("returns the reply data (message and token)", async () => {
			fetch.mockResponseOnce(
				JSON.stringify({ message: "Post deleted", token: "newToken" }),
				{ status: 200 },
			);

			const data = await deletePost("testToken", "post123");

			expect(data).toEqual({ message: "Post deleted", token: "newToken" });
		});

		test("rejects with the API's message if the status is not 200", async () => {
			// the backend's real 403 reply, copied from requireOwner.js
			fetch.mockResponseOnce(
				JSON.stringify({ message: "You can only alter your own content" }),
				{ status: 403 },
			);

			let error;
			try {
				await deletePost("testToken", "post123");
			} catch (err) {
				error = err;
			}

			expect(error).toBeDefined();
			expect(error.message).toEqual("You can only alter your own content");
		});

		test("rejects with a fallback message if the API sends no message", async () => {
			// an empty body, so there is no message for the service to use
			fetch.mockResponseOnce("", { status: 500 });

			let error;
			try {
				await deletePost("testToken", "post123");
			} catch (err) {
				error = err;
			}

			expect(error).toBeDefined();
			expect(error.message).toEqual("Unable to delete post, please try again");
		});

		test("rejects with a friendly message if the server is down", async () => {
			// fetch itself fails (no reply at all), like when the backend isn't running
			fetch.mockRejectOnce(new Error("Failed to fetch"));

			let error;
			try {
				await deletePost("testToken", "post123");
			} catch (err) {
				error = err;
			}

			expect(error).toBeDefined();
			expect(error.message).toEqual("Something went wrong, please try again");
		});
	});
});
