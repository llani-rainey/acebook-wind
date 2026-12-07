import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

import Comments from "../../src/components/Comments";
import { getComments, createComment } from "../../src/services/comments";

vi.mock("../../src/services/comments");

describe("Comments", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.setItem("token", "testToken");
  });

  test("fetches and displays the post's comments with author usernames", async () => {
    getComments.mockResolvedValue({
      comments: [
        { _id: "c1", body: "First!", author: { username: "alice" } },
        { _id: "c2", body: "Second", author: { username: "bob" } },
      ],
      token: "newToken",
    });

    render(<Comments postId="post123" />);

    expect(await screen.findByText("First!")).toBeTruthy();
    expect(screen.getByText("alice")).toBeTruthy();
    expect(screen.getByText("Second")).toBeTruthy();
    expect(screen.getByText("bob")).toBeTruthy();
    expect(getComments).toHaveBeenCalledWith("testToken", "post123");
    expect(localStorage.getItem("token")).toEqual("newToken");
  });

  test("submits a new comment and adds it to the list", async () => {
    getComments.mockResolvedValue({ comments: [], token: "newToken" });
    createComment.mockResolvedValue({
      comment: { _id: "c3", body: "Great post", author: { username: "alice" } },
      token: "newerToken",
    });

    render(<Comments postId="post123" />);
    const user = userEvent.setup();

    await user.type(screen.getByRole("textbox", { name: "Write a comment" }), "Great post");
    await user.click(screen.getByRole("button", { name: "Comment" }));

    expect(createComment).toHaveBeenCalledWith("newToken", "post123", "Great post");
    expect(await screen.findByText("Great post")).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Write a comment" }).value).toEqual("");
    expect(localStorage.getItem("token")).toEqual("newerToken");
  });

  test("disables the Comment button when the input is blank", async () => {
    getComments.mockResolvedValue({ comments: [], token: "newToken" });

    render(<Comments postId="post123" />);
    const user = userEvent.setup();

    const button = screen.getByRole("button", { name: "Comment" });
    expect(button.disabled).toBe(true);

    await user.type(screen.getByRole("textbox", { name: "Write a comment" }), "   ");
    expect(button.disabled).toBe(true);
  });

  test("shows an error if the comment fails to save", async () => {
    getComments.mockResolvedValue({ comments: [], token: "newToken" });
    createComment.mockRejectedValue(new Error("Unable to create comment"));

    render(<Comments postId="post123" />);
    const user = userEvent.setup();

    await user.type(screen.getByRole("textbox", { name: "Write a comment" }), "Hi");
    await user.click(screen.getByRole("button", { name: "Comment" }));

    expect((await screen.findByRole("alert")).textContent).toEqual(
      "Unable to create comment"
    );
  });
});
