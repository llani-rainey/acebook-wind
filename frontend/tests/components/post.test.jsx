import { render, screen } from "@testing-library/react";
import { vi } from "vitest";

import Post from "../../src/components/Post";
import { getComments } from "../../src/services/comments";

vi.mock("../../src/services/comments");

// Mocking the auth context so Comments can save refreshed tokens.
// The fake login saves to localStorage, like the real one does.
vi.mock("../../src/context/AuthContext", () => ({
  useAuth: () => ({
    login: (token) => localStorage.setItem("token", token),
  }),
}));

describe("Post", () => {
  test("displays the message as an article", () => {
    const testPost = { _id: "123", message: "test message" };
    render(<Post post={testPost} />);

    const article = screen.getByRole("article");
    expect(article.textContent).toBe("test message");
  });

  test("shows a comments section for the post", async () => {
    localStorage.setItem("token", "testToken");
    getComments.mockResolvedValue({
      comments: [{ _id: "c1", body: "a comment", author: { username: "alice" } }],
      token: "newToken",
    });
    render(<Post post={{ _id: "123", message: "test message" }} />);

    expect(await screen.findByText("a comment")).toBeTruthy();
    expect(getComments).toHaveBeenCalledWith("testToken", "123");
  });
});
