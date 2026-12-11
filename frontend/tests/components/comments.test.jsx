import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

import Comments from "../../src/components/Comments";
import {
  getComments,
  createComment,
  updateComment,
  deleteComment,
  toggleCommentLike,
} from "../../src/services/comments";

vi.mock("../../src/services/comments");

// Mocking the auth context so Comments can save refreshed tokens.
// The fake login saves to localStorage, like the real one does.
vi.mock("../../src/context/AuthContext", () => ({
  useAuth: () => ({
    login: (token) => localStorage.setItem("token", token),
  }),
}));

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

  describe("editing and deleting", () => {
    // A fake JWT whose payload says the logged in user is "me".
    const myToken = `header.${btoa(JSON.stringify({ sub: "me" }))}.signature`;

    beforeEach(() => {
      localStorage.setItem("token", myToken);
      getComments.mockResolvedValue({
        comments: [
          { _id: "c1", body: "My comment", author: { _id: "me", username: "alice" } },
          { _id: "c2", body: "Their comment", author: { _id: "them", username: "bob" } },
        ],
        token: myToken,
      });
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    test("only shows Edit and Delete on the user's own comments", async () => {
      render(<Comments postId="post123" />);
      await screen.findByText("My comment");

      expect(screen.getAllByRole("button", { name: "Edit" }).length).toEqual(1);
      expect(screen.getAllByRole("button", { name: "Delete" }).length).toEqual(1);
    });

    test("edits a comment and shows the updated text", async () => {
      updateComment.mockResolvedValue({
        comment: {
          _id: "c1",
          body: "Edited comment",
          author: { _id: "me", username: "alice" },
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-02T00:00:00.000Z",
        },
        token: myToken,
      });

      render(<Comments postId="post123" />);
      const user = userEvent.setup();
      await screen.findByText("My comment");

      await user.click(screen.getByRole("button", { name: "Edit" }));
      const input = screen.getByRole("textbox", { name: "Edit comment" });
      expect(input.value).toEqual("My comment");

      await user.clear(input);
      await user.type(input, "Edited comment");
      await user.click(screen.getByRole("button", { name: "Save" }));

      expect(updateComment).toHaveBeenCalledWith(myToken, "post123", "c1", "Edited comment");
      expect(await screen.findByText("Edited comment")).toBeTruthy();
      expect(screen.getByText("(edited)")).toBeTruthy();
      expect(screen.queryByRole("textbox", { name: "Edit comment" })).toBeNull();
    });

    test("cancelling an edit keeps the original text", async () => {
      render(<Comments postId="post123" />);
      const user = userEvent.setup();
      await screen.findByText("My comment");

      await user.click(screen.getByRole("button", { name: "Edit" }));
      await user.type(screen.getByRole("textbox", { name: "Edit comment" }), " changed");
      await user.click(screen.getByRole("button", { name: "Cancel" }));

      expect(screen.getByText("My comment")).toBeTruthy();
      expect(updateComment).not.toHaveBeenCalled();
    });

    test("shows an error if the edit fails", async () => {
      updateComment.mockRejectedValue(new Error("Unable to update comment"));

      render(<Comments postId="post123" />);
      const user = userEvent.setup();
      await screen.findByText("My comment");

      await user.click(screen.getByRole("button", { name: "Edit" }));
      await user.click(screen.getByRole("button", { name: "Save" }));

      expect((await screen.findByRole("alert")).textContent).toEqual(
        "Unable to update comment"
      );
    });

    test("deletes a comment after confirming", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(true);
      deleteComment.mockResolvedValue({ message: "Comment deleted", token: myToken });

      render(<Comments postId="post123" />);
      const user = userEvent.setup();
      await screen.findByText("My comment");

      await user.click(screen.getByRole("button", { name: "Delete" }));

      expect(deleteComment).toHaveBeenCalledWith(myToken, "post123", "c1");
      expect(screen.queryByText("My comment")).toBeNull();
      expect(screen.getByText("Their comment")).toBeTruthy();
    });

    test("does not delete if the user cancels the confirmation", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(false);

      render(<Comments postId="post123" />);
      const user = userEvent.setup();
      await screen.findByText("My comment");

      await user.click(screen.getByRole("button", { name: "Delete" }));

      expect(deleteComment).not.toHaveBeenCalled();
      expect(screen.getByText("My comment")).toBeTruthy();
    });
  });

  describe("liking", () => {
    const myToken = `header.${btoa(JSON.stringify({ sub: "me" }))}.signature`;

    beforeEach(() => {
      localStorage.setItem("token", myToken);
      getComments.mockResolvedValue({
        comments: [
          {
            _id: "c1",
            body: "Nice one",
            author: { _id: "them", username: "bob" },
            likes: ["someone-else"],
          },
          {
            _id: "c2",
            body: "Already liked",
            author: { _id: "them", username: "bob" },
            likes: ["me", "someone-else"],
          },
        ],
        token: myToken,
      });
    });

    test("shows a like button and like count on each comment", async () => {
      render(<Comments postId="post123" />);
      await screen.findByText("Nice one");

      expect(screen.getByRole("button", { name: "Like comment" })).toBeTruthy();
      expect(screen.getByRole("button", { name: "Unlike comment" })).toBeTruthy();
      expect(screen.getByText("1").className).toContain("like-counter");
      expect(screen.getByText("2").className).toContain("like-counter");
    });

    test("shows whether the current user has liked the comment", async () => {
      render(<Comments postId="post123" />);
      await screen.findByText("Nice one");

      expect(
        screen.getByRole("button", { name: "Like comment" }).getAttribute("aria-pressed"),
      ).toEqual("false");
      expect(
        screen.getByRole("button", { name: "Unlike comment" }).getAttribute("aria-pressed"),
      ).toEqual("true");
    });

    test("likes a comment and updates the count straight away", async () => {
      toggleCommentLike.mockResolvedValue({
        comment: {
          _id: "c1",
          body: "Nice one",
          author: { _id: "them", username: "bob" },
          likes: ["someone-else", "me"],
        },
        token: "likedToken",
      });

      render(<Comments postId="post123" />);
      const user = userEvent.setup();
      await user.click(await screen.findByRole("button", { name: "Like comment" }));

      expect(toggleCommentLike).toHaveBeenCalledWith(myToken, "post123", "c1");
      expect(await screen.findAllByRole("button", { name: "Unlike comment" })).toHaveLength(2);
      expect(screen.getAllByText("2")).toHaveLength(2);
      expect(localStorage.getItem("token")).toEqual("likedToken");
    });

    test("unlikes a comment", async () => {
      toggleCommentLike.mockResolvedValue({
        comment: {
          _id: "c2",
          body: "Already liked",
          author: { _id: "them", username: "bob" },
          likes: ["someone-else"],
        },
        token: myToken,
      });

      render(<Comments postId="post123" />);
      const user = userEvent.setup();
      await user.click(await screen.findByRole("button", { name: "Unlike comment" }));

      expect(toggleCommentLike).toHaveBeenCalledWith(myToken, "post123", "c2");
      expect(await screen.findAllByRole("button", { name: "Like comment" })).toHaveLength(2);
    });

    test("disables the like button while the request is in flight", async () => {
      let resolveLike;
      toggleCommentLike.mockReturnValue(
        new Promise((resolve) => {
          resolveLike = resolve;
        }),
      );

      render(<Comments postId="post123" />);
      const user = userEvent.setup();
      const button = await screen.findByRole("button", { name: "Like comment" });
      await user.click(button);

      expect(button.disabled).toBe(true);

      resolveLike({
        comment: { _id: "c1", body: "Nice one", likes: ["someone-else", "me"] },
        token: myToken,
      });
      expect(
        (await screen.findAllByRole("button", { name: "Unlike comment" }))[0].disabled,
      ).toBe(false);
    });

    test("shows an error if liking fails and leaves the count unchanged", async () => {
      toggleCommentLike.mockRejectedValue(new Error("Unable to like comment"));

      render(<Comments postId="post123" />);
      const user = userEvent.setup();
      await user.click(await screen.findByRole("button", { name: "Like comment" }));

      expect((await screen.findByRole("alert")).textContent).toEqual(
        "Unable to like comment",
      );
      expect(screen.getByRole("button", { name: "Like comment" })).toBeTruthy();
      expect(screen.getByText("1")).toBeTruthy();
    });
  });
});
