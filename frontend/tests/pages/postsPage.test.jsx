import { render, screen } from "@testing-library/react";
import { vi } from "vitest";

import { PostsPage } from "../../src/pages/Posts/PostsPage";
import { getPosts } from "../../src/services/posts";
import { useNavigate } from "react-router";
import userEvent from "@testing-library/user-event";
import { useAuth } from "../../src/context/AuthContext";

// Mocking the getPosts service
vi.mock("../../src/services/posts", () => {
	const getPostsMock = vi.fn();
	return { getPosts: getPostsMock };
});

// Mocking React Router's useNavigate function
vi.mock("react-router", () => {
	const navigateMock = vi.fn();
	const useNavigateMock = () => navigateMock; // Create a mock function for useNavigate
	return { useNavigate: useNavigateMock };
});

// Mocking the Context
vi.mock("../../src/context/AuthContext", () => ({
	useAuth: vi.fn(),
}));

describe("Posts Page", () => {
	beforeEach(() => {
		window.localStorage.removeItem("token");
		useAuth.mockReturnValue({ logout: vi.fn() });
	});

	test("It displays posts from the backend", async () => {
		window.localStorage.setItem("token", "testToken");

		const mockPosts = [{ _id: "12345", message: "Test Post 1" }];

		getPosts.mockResolvedValue({ posts: mockPosts, token: "newToken" });

		render(<PostsPage />);

		const post = await screen.findByRole("article");
		expect(post.textContent).toEqual("Test Post 1");
	});

	test("It navigates to login if no token is present", async () => {
		render(<PostsPage />);
		const navigateMock = useNavigate();
		expect(navigateMock).toHaveBeenCalledWith("/login");
	});

	test("It only shows posts that match the search", async () => {
		window.localStorage.setItem("token", "testToken");

		const mockPosts = [
			{ _id: "1", message: "instant noodles" },
			{ _id: "2", message: "Hello!" },
		];
		getPosts.mockResolvedValue({ posts: mockPosts, token: "newToken" });

		render(<PostsPage />);
		await screen.findAllByRole("article");

		await userEvent.type(screen.getByPlaceholderText("Search posts"), "noodles");

		const posts = screen.getAllByRole("article");
		expect(posts.length).toEqual(1);
		expect(posts[0].textContent).toEqual("instant noodles");
	});
});