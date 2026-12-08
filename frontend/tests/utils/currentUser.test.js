import { describe, expect, test } from "vitest";
import { getUserIdFromToken } from "../../src/utils/currentUser";

describe("getUserIdFromToken", () => {
  test("returns the sub claim from a JWT", () => {
    const token = `header.${btoa(JSON.stringify({ sub: "abc123" }))}.signature`;
    expect(getUserIdFromToken(token)).toEqual("abc123");
  });

  test("returns null when there is no token", () => {
    expect(getUserIdFromToken(null)).toBeNull();
  });

  test("returns null for a malformed token", () => {
    expect(getUserIdFromToken("not-a-jwt")).toBeNull();
  });
});
