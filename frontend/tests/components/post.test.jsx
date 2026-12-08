import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

vi.mock("../../src/context/AuthContext", () => ({
	useAuth: () => ({ userId: "user-1" }),
}));

describe("Post", () => {
	test("displays the message as an article", () => {
		const testPost = { _id: "123", message: "test message" };
		render(<Post post={testPost} />);

		const article = screen.getByRole("article");
		expect(article.textContent).toBe("test message");
	});

	test("calls onLike with the post id when the like button is clicked", async () => {
		const onLike = vi.fn();
		const post = { _id: "post123", message: "Hello", likes: [] };

		render(<Post post={post} onLike={onLike} />);

		await userEvent.click(screen.getByRole("button", { name: "Like post" }));

		expect(onLike).toHaveBeenCalledWith("post123");
	});
});
