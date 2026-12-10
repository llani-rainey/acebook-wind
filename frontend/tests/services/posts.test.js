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

			await deletePost("testToken", "post123");

			const fetchArguments = fetch.mock.lastCall;
			const url = fetchArguments[0];
			const options = fetchArguments[1];

			// TODO(human): 3 expects: the url (no /like), the method, the Authorization header
		});

		test("returns the new token", async () => {
			// TODO(human): mockResponseOnce with the same reply shape as above

			// TODO(human): const data = await deletePost(...)

			// TODO(human): expect data.token to equal the token you faked
		});

		test("rejects with an error if the status is not 200", async () => {
			// TODO(human): fake a 403 reply (someone else's post), any message body

			let error;
			try {
				// TODO(human): call deletePost
			} catch (err) {
				error = err;
			}

			// TODO(human): expect error to be defined, and its message to be "Unable to delete post"
		});
	});
});
