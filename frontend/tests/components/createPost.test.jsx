import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

import CreatePost from "../../src/components/CreatePost";
import { createPost } from "../../src/services/posts";

// Fake the posts service so no real backend call happens
vi.mock("../../src/services/posts");

describe("CreatePost", () => {
  test("submits the typed message and refreshes the feed", async () => {
    localStorage.setItem("token", "testToken");
    createPost.mockResolvedValue({});
    const onPostCreated = vi.fn();

    render(<CreatePost onPostCreated={onPostCreated} />);
    const user = userEvent.setup();

    // simulate a user typing a message and clicking Post
    await user.type(screen.getByRole("textbox"), "my new post");
    await user.click(screen.getByRole("button", { name: "Post" }));

    expect(createPost).toHaveBeenCalledWith("testToken", "my new post",null);
    expect(onPostCreated).toHaveBeenCalled();
  });
  
    test("shows an error and keeps the message when posting fails", async () => {
    localStorage.setItem("token", "testToken");
    createPost.mockRejectedValue(new Error("Unable to create post, please try again"));
    const onPostCreated = vi.fn();

    render(<CreatePost onPostCreated={onPostCreated} />);
    const user = userEvent.setup();

    await user.type(screen.getByRole("textbox"), "my new post");
    await user.click(screen.getByRole("button", { name: "Post" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Unable to create post, please try again");
    expect(screen.getByRole("textbox").value).toBe("my new post");
    expect(onPostCreated).not.toHaveBeenCalled();
  });

  test("disables the button while a post is being created", async () => {
    localStorage.setItem("token", "testToken");
    createPost.mockClear();
    // a promise that never finishes, so the post stays "in progress"
    createPost.mockReturnValue(new Promise(() => {}));

    render(<CreatePost onPostCreated={vi.fn()} />);
    const user = userEvent.setup();

    await user.type(screen.getByRole("textbox"), "my new post");
    await user.click(screen.getByRole("button", { name: "Post" }));

    const button = screen.getByRole("button", { name: "Posting..." });
    expect(button.disabled).toBe(true);

    // clicking again should not send a second post
    await user.click(button);
    expect(createPost).toHaveBeenCalledTimes(1);
  });
});