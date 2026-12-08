import createFetchMock from "vitest-fetch-mock";
import { describe, vi } from "vitest";

import { login, signup } from "../../src/services/authentication";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

// Mock fetch function
createFetchMock(vi).enableMocks();

describe("authentication service", () => {
  describe("login", () => {
    test("calls the backend url for a token", async () => {
      const testIdentifier = "testUser";
      const testPassword = "12345678";

      fetch.mockResponseOnce(JSON.stringify({ token: "testToken" }), {
        status: 201,
      });

      await login(testIdentifier, testPassword);

      // This is an array of the arguments that were last passed to fetch
      const fetchArguments = fetch.mock.lastCall;
      const url = fetchArguments[0];
      const options = fetchArguments[1];

      expect(url).toEqual(`${BACKEND_URL}/tokens`);
      expect(options.method).toEqual("POST");
      expect(options.body).toEqual(
        JSON.stringify({ identifier: testIdentifier, password: testPassword })
      );
      expect(options.headers["Content-Type"]).toEqual("application/json");
    });

    test("returns the token if the request was a success", async () => {
      const testEmail = "test@testEmail.com";
      const testPassword = "12345678";

      fetch.mockResponseOnce(JSON.stringify({ token: "testToken" }), {
        status: 201,
      });

      const token = await login(testEmail, testPassword);
      expect(token).toEqual("testToken");
    });

    test("throws an error if the request failed", async () => {
      const testEmail = "test@testEmail.com";
      const testPassword = "12345678";

      fetch.mockResponseOnce(JSON.stringify({ message: "Wrong Password" }), {
        status: 403,
      });

      let error;
      try {
        await login(testEmail, testPassword);
      } catch (err) {
        error = err;
      }

      // Check that an error was thrown, and that it has the right message
      expect(error).toBeDefined();
      expect(error.message).toEqual(
          "Something went wrong, please try again"
      );
    });
        test("throws a clear message when the details are wrong (401)", async () => {
      fetch.mockResponseOnce(JSON.stringify({ message: "User not found" }), {
        status: 401,
      });

      await expect(login("testUser", "wrongpass")).rejects.toThrow(
        "Email, username or password is incorrect"
      );
    });

    test("throws a clear message when details are missing (400)", async () => {
      fetch.mockResponseOnce(JSON.stringify({ message: "Missing credentials" }), {
        status: 400,
      });

      await expect(login("", "")).rejects.toThrow(
        "Please enter your email or username and password"
      );
    });

    test("throws a clear message when the server can't be reached", async () => {
      fetch.mockRejectOnce(new Error("Failed to fetch"));

      await expect(login("testUser", "1234")).rejects.toThrow(
        "Something went wrong, please try again"
      );
    });
  });

  describe("signup", () => {
    test("calls the backend url for a token", async () => {
      const testEmail = "test@testEmail.com";
      const testPassword = "12345678";

      fetch.mockResponseOnce("", {
        status: 201,
      });

      await signup(testEmail, testPassword);

      // This is an array of the arguments that were last passed to fetch
      const fetchArguments = fetch.mock.lastCall;
      const url = fetchArguments[0];
      const options = fetchArguments[1];

      expect(url).toEqual(`${BACKEND_URL}/users`);
      expect(options.method).toEqual("POST");
      expect(options.body).toEqual(
        JSON.stringify({ email: testEmail, password: testPassword })
      );
      expect(options.headers["Content-Type"]).toEqual("application/json");
    });

    test("returns nothing if the signup request was a success", async () => {
      const testEmail = "test@testEmail.com";
      const testPassword = "12345678";

      fetch.mockResponseOnce(JSON.stringify(""), {
        status: 201,
      });

      const token = await signup(testEmail, testPassword);
      expect(token).toEqual(undefined);
    });

    test("throws an error if the request failed", async () => {
      const testEmail = "test@testEmail.com";
      const testPassword = "12345678";

      fetch.mockResponseOnce(
        JSON.stringify({ message: "User already exists" }),
        {
          status: 400,
        }
      );

      let error;
      try {
        await signup(testEmail, testPassword);
      } catch (err) {
        error = err;
      }

      // Check that an error was thrown, and that it has the right message
      expect(error).toBeDefined();
      expect(error.message).toEqual(
        "User already exists"
      );
    });

    test("throws a clear message when the server can't be reached", async () => {
      fetch.mockRejectOnce(new Error("Failed to fetch"));

      await expect(signup("test@testEmail.com", "12345678", "testuser")).rejects.toThrow(
        "Something went wrong, please try again"
      );
    });

    test("falls back to a general message if the backend sends none", async () => {
      fetch.mockResponseOnce("", { status: 500 });

      await expect(signup("test@testEmail.com", "12345678", "testuser")).rejects.toThrow(
        "Something went wrong, please try again"
      );
    });
  });
});
