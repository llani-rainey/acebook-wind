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
});