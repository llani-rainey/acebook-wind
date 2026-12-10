import createFetchMock from "vitest-fetch-mock";
import { describe, expect, vi } from "vitest";

import { getFriends, addFriend, removeFriend } from "../../src/services/friends";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

// Mock fetch function
createFetchMock(vi).enableMocks();

describe("friends service", () => {
  describe("getFriends", () => {
    test("sends a GET request with the token", async () => {
      fetch.mockResponseOnce(JSON.stringify({ friends: [], token: "newToken" }), {
        status: 200,
      });

      await getFriends("testToken");

      const fetchArguments = fetch.mock.lastCall;
      const url = fetchArguments[0];
      const options = fetchArguments[1];

      expect(url).toEqual(`${BACKEND_URL}/friends`);
      expect(options.method).toEqual("GET");
      expect(options.headers["Authorization"]).toEqual("Bearer testToken");
    });

    test("returns the friends and the refreshed token", async () => {
      const friends = [{ _id: "1", username: "friendone" }];
      fetch.mockResponseOnce(JSON.stringify({ friends, token: "newToken" }), {
        status: 200,
      });

      const data = await getFriends("testToken");

      expect(data.friends).toEqual(friends);
      expect(data.token).toEqual("newToken");
    });

    test("rejects with an error if the status is not 200", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ message: "Something went wrong" }),
        { status: 500 }
      );

      await expect(getFriends("testToken")).rejects.toThrow("Unable to fetch friends");
    });
  });

  describe("addFriend", () => {
    test("sends a POST request to the friend's id with the token", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ message: "Friend added", friend: {}, token: "newToken" }),
        { status: 201 }
      );

      await addFriend("testToken", "friend123");

      const fetchArguments = fetch.mock.lastCall;
      const url = fetchArguments[0];
      const options = fetchArguments[1];

      expect(url).toEqual(`${BACKEND_URL}/friends/friend123`);
      expect(options.method).toEqual("POST");
      expect(options.headers["Authorization"]).toEqual("Bearer testToken");
    });

    test("returns the friend and the refreshed token", async () => {
      const friend = { _id: "friend123", username: "friendone" };
      fetch.mockResponseOnce(
        JSON.stringify({ message: "Friend added", friend, token: "newToken" }),
        { status: 201 }
      );

      const data = await addFriend("testToken", "friend123");

      expect(data.friend).toEqual(friend);
      expect(data.token).toEqual("newToken");
    });

    test("rejects with the server's message if the status is not 201", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ message: "You are already friends" }),
        { status: 409 }
      );

      await expect(addFriend("testToken", "friend123")).rejects.toThrow(
        "You are already friends"
      );
    });

    test("rejects with a general message if the server sends none", async () => {
      fetch.mockResponseOnce("", { status: 500 });

      await expect(addFriend("testToken", "friend123")).rejects.toThrow(
        "Unable to add friend"
      );
    });

    test("rejects when adding yourself", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ message: "You can't add yourself as a friend" }),
        { status: 400 }
      );

      await expect(addFriend("testToken", "me123")).rejects.toThrow(
        "You can't add yourself as a friend"
      );
    });
  });

  describe("removeFriend", () => {
    test("sends a DELETE request to the friend's id with the token", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ message: "Friend removed", friend: {}, token: "newToken" }),
        { status: 200 }
      );

      await removeFriend("testToken", "friend123");

      const fetchArguments = fetch.mock.lastCall;
      const url = fetchArguments[0];
      const options = fetchArguments[1];

      expect(url).toEqual(`${BACKEND_URL}/friends/friend123`);
      expect(options.method).toEqual("DELETE");
      expect(options.headers["Authorization"]).toEqual("Bearer testToken");
    });

    test("returns the removed friend and the refreshed token", async () => {
      const friend = { _id: "friend123", username: "friendone" };
      fetch.mockResponseOnce(
        JSON.stringify({ message: "Friend removed", friend, token: "newToken" }),
        { status: 200 }
      );

      const data = await removeFriend("testToken", "friend123");

      expect(data.friend).toEqual(friend);
      expect(data.token).toEqual("newToken");
    });

    test("rejects with the server's message if the status is not 200", async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ message: "User not found" }),
        { status: 404 }
      );

      await expect(removeFriend("testToken", "friend123")).rejects.toThrow(
        "User not found"
      );
    });

    test("rejects with a general message if the server sends none", async () => {
      fetch.mockResponseOnce("", { status: 500 });

      await expect(removeFriend("testToken", "friend123")).rejects.toThrow(
        "Unable to remove friend"
      );
    });
  });
});