import { render, screen } from "@testing-library/react";

import Post from "../../src/components/Post";

describe("Post", () => {
  test("displays the message as an article", () => {
    const testPost = { _id: "123", message: "test message" };
    render(<Post post={testPost} />);

    const article = screen.getByRole("article");
    expect(article.textContent).toContain("test message");
  });

  test("renders the author's username and uploaded profile avatar", () => {
    const testPost = {
      _id: "124",
      message: "hello with avatar",
      author: {
        username: "sarah",
        profileImage: "/uploads/sarah-123.png",
      },
    };
    render(<Post post={testPost} />);

    expect(screen.getByText("sarah")).not.toBeNull();
    expect(screen.getByText("hello with avatar")).not.toBeNull();

    const avatar = screen.getByAltText("sarah");
    expect(avatar.getAttribute("src")).toContain("/uploads/sarah-123.png");
  });

  test("falls back to the default stock avatar and Unknown User when author is missing", () => {
    const testPost = { _id: "125", message: "legacy post" };
    render(<Post post={testPost} />);

    expect(screen.getByText("Unknown User")).not.toBeNull();
    const avatar = screen.getByAltText("User");
    expect(avatar.getAttribute("src")).toEqual("/images/fanStock.jpg");
  });
});