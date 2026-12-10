import createFetchMock from "vitest-fetch-mock";
import { describe, expect, vi } from "vitest";

import { searchUsers } from "../../src/services/users";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

createFetchMock(vi).enableMocks();

describe("users service", () => {
	describe("searchUsers", () => {
		test("sends a GET request with the search text and token", async () => {
			fetch.mockResponseOnce(JSON.stringify({ users: [], token: "newToken" }), {
				status: 200,
			});

			await searchUsers("testToken", "deb");

			const [url, options] = fetch.mock.lastCall;
			expect(url).toEqual(`${BACKEND_URL}/users/search?q=deb`);
			expect(options.method).toEqual("GET");
			expect(options.headers["Authorization"]).toEqual("Bearer testToken");
		});

		test("encodes special characters in the search text", async () => {
			fetch.mockResponseOnce(JSON.stringify({ users: [], token: "newToken" }), {
				status: 200,
			});

			await searchUsers("testToken", "a&b");

			const [url] = fetch.mock.lastCall;
			expect(url).toEqual(`${BACKEND_URL}/users/search?q=a%26b`);
		});

		test("returns the users and the refreshed token", async () => {
			const users = [{ _id: "1", username: "desk_debbie" }];
			fetch.mockResponseOnce(JSON.stringify({ users, token: "newToken" }), {
				status: 200,
			});

			const data = await searchUsers("testToken", "deb");

			expect(data.users).toEqual(users);
			expect(data.token).toEqual("newToken");
		});

		test("rejects with an error if the status is not 200", async () => {
			fetch.mockResponseOnce("", { status: 500 });

			await expect(searchUsers("testToken", "deb")).rejects.toThrow(
				"Unable to search users, please try again",
			);
		});

		test("rejects with a friendly message if the server is down", async () => {
			fetch.mockRejectOnce(new Error("Failed to fetch"));

			await expect(searchUsers("testToken", "deb")).rejects.toThrow(
				"Something went wrong, please try again",
			);
		});
	});
});