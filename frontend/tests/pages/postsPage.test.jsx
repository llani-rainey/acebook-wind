import { render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";

import { PostsPage } from "../../src/pages/Posts/PostsPage";
import { getPosts, toggleLike, deletePost } from "../../src/services/posts";
import { useNavigate, MemoryRouter } from "react-router";
import userEvent from "@testing-library/user-event";
import { useAuth } from "../../src/context/AuthContext";

// Mocking the service functions
vi.mock("../../src/services/posts", () => ({
	getPosts: vi.fn(),
	toggleLike: vi.fn(),
	deletePost: vi.fn(),
}));

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal();

  const navigateMock = vi.fn();

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

// Mocking the Context
vi.mock("../../src/context/AuthContext", () => ({
	useAuth: vi.fn(),
}));

const mockLogin = vi.fn();

describe("Posts Page", () => {
	beforeEach(() => {
		mockLogin.mockClear();
		useAuth.mockReturnValue({
			token: "testToken",
			login: mockLogin,
			userId: "user-1",
			logout: vi.fn(),
		});
	});

	test("It displays posts from the backend", async () => {
		window.localStorage.setItem("token", "testToken");

		const mockPosts = [{ _id: "12345", message: "Test Post 1" }];

		getPosts.mockResolvedValue({ posts: mockPosts, token: "newToken" });

		render(
			<MemoryRouter>
				<PostsPage />
			</MemoryRouter>
			);

		const post = await screen.findByRole("article");
		expect(post.textContent).toContain("Test Post 1");
	});

	test("It navigates to login if no token is present", async () => {
		useAuth.mockReturnValue({ token: null, login: mockLogin });

		render(
			<MemoryRouter>
				<PostsPage />
			</MemoryRouter>
			);
		const navigateMock = useNavigate();
		expect(navigateMock).toHaveBeenCalledWith("/login");
	});

	test("It logs out and navigates to login if fetching posts fails", async () => {
		const logoutMock = vi.fn();
		useAuth.mockReturnValue({
			token: "expiredToken",
			login: mockLogin,
			logout: logoutMock,
		});
		getPosts.mockRejectedValue(new Error("Unable to fetch posts"));
		vi.spyOn(console, "error").mockImplementation(() => {});

		render(<PostsPage />);
		const navigateMock = useNavigate();

		await waitFor(() => expect(logoutMock).toHaveBeenCalledTimes(1));
		expect(navigateMock).toHaveBeenCalledWith("/login");
	});

	test("It only shows posts that match the search", async () => {
		window.localStorage.setItem("token", "testToken");

		const mockPosts = [
			{ _id: "1", message: "instant noodles" },
			{ _id: "2", message: "Hello!" },
		];
		getPosts.mockResolvedValue({ posts: mockPosts, token: "newToken" });

		render(
			<MemoryRouter>
				<PostsPage />
			</MemoryRouter>
			);
		await screen.findAllByRole("article");

		await userEvent.type(
			screen.getByPlaceholderText("Search posts"),
			"noodles",
		);

		const posts = screen.getAllByRole("article");
		expect(posts.length).toEqual(1);
		expect(posts[0].textContent).toContain("instant noodles");
	});

	test("It shows the newest posts first by default", async () => {
		window.localStorage.setItem("token", "testToken");

		const mockPosts = [
			{ _id: "1", message: "old post", createdAt: "2026-12-01T10:00:00Z" },
			{ _id: "2", message: "new post", createdAt: "2026-12-03T10:00:00Z" },
		];
		getPosts.mockResolvedValue({ posts: mockPosts, token: "newToken" });

		render(
			<MemoryRouter>
				<PostsPage />
			</MemoryRouter>
			);

		const posts = await screen.findAllByRole("article");
		expect(posts[0].textContent).toContain("new post");
		expect(posts[1].textContent).toContain("old post");
	});

	test("It shows the oldest posts first when Oldest first is picked", async () => {
		window.localStorage.setItem("token", "testToken");

		const mockPosts = [
			{ _id: "1", message: "new post", createdAt: "2026-12-03T10:00:00Z" },
			{ _id: "2", message: "old post", createdAt: "2026-12-01T10:00:00Z" },
		];
		getPosts.mockResolvedValue({ posts: mockPosts, token: "newToken" });

		render(
			<MemoryRouter>
				<PostsPage />
			</MemoryRouter>
			);
		await screen.findAllByRole("article");

		await userEvent.selectOptions(screen.getByRole("combobox"), "oldest");

		const posts = screen.getAllByRole("article");
		expect(posts[0].textContent).toContain("old post");
		expect(posts[1].textContent).toContain("new post");
	});

	test("It shows the most liked posts first when Most liked is picked", async () => {
		window.localStorage.setItem("token", "testToken");

		const mockPosts = [
			{ _id: "1", message: "one like", likes: ["user1"] },
			{ _id: "2", message: "three likes", likes: ["user1", "user2", "user3"] },
			{ _id: "3", message: "no likes" },
		];
		getPosts.mockResolvedValue({ posts: mockPosts, token: "newToken" });

		render(
			<MemoryRouter>
				<PostsPage />
			</MemoryRouter>
			);
		await screen.findAllByRole("article");

		await userEvent.selectOptions(screen.getByRole("combobox"), "liked");

		const posts = screen.getAllByRole("article");
		expect(posts[0].textContent).toContain("three likes");
		expect(posts[1].textContent).toContain("one like");
		expect(posts[2].textContent).toContain("no likes");
	});

	test("It saves the refreshed token through the auth context", async () => {
		const loginMock = vi.fn();
		useAuth.mockReturnValue({ token: "testToken", login: loginMock });

		getPosts.mockResolvedValue({
			posts: [{ _id: "1", message: "hello" }],
			token: "newToken",
		});

		render(
			<MemoryRouter>
				<PostsPage />
			</MemoryRouter>
			);
		await screen.findByRole("article");

		expect(loginMock).toHaveBeenCalledWith("newToken");
	});

	test("It shows the unlike button after a post is liked", async () => {
		getPosts.mockResolvedValue({
			posts: [{ _id: "post123", message: "Hello", likes: [] }],
			token: "newToken",
		});
		toggleLike.mockResolvedValue({
			post: { _id: "post123", message: "Hello", likes: ["user-1"] },
			token: "newerToken",
		});

		render(
			<MemoryRouter>
				<PostsPage />
			</MemoryRouter>
			);

		await userEvent.click(
			await screen.findByRole("button", { name: "Like post" }),
		);

		expect(
			await screen.findByRole("button", { name: "Unlike post" }),
		).toBeTruthy();
		expect(toggleLike).toHaveBeenCalledWith("testToken", "post123");
		expect(mockLogin).toHaveBeenCalledWith("newerToken");
	});

	test("It increases the like count after a post is liked", async () => {
		getPosts.mockResolvedValue({
			posts: [{ _id: "post123", message: "Hello", likes: ["user-2"] }],
			token: "newToken",
		});
		toggleLike.mockResolvedValue({
			post: { _id: "post123", message: "Hello", likes: ["user-2", "user-1"] },
			token: "newerToken",
		});

		render(
			<MemoryRouter>
				<PostsPage />
			</MemoryRouter>
			);

		expect(await screen.findByText("1")).toBeTruthy();

		await userEvent.click(screen.getByRole("button", { name: "Like post" }));

		expect(await screen.findByText("2")).toBeTruthy();
		expect(screen.queryByText("1")).toBeNull();
	});

	test("It removes the post after Delete is clicked and confirmed", async () => {
		getPosts.mockResolvedValue({
			posts: [
				{ _id: "post123", message: "my post", author: { _id: "user-1", username: "me" } },
			],
			token: "newToken",
		});
		deletePost.mockResolvedValue({ message: "Post deleted", token: "newerToken" });
		vi.spyOn(window, "confirm").mockReturnValue(true);

		render(
			<MemoryRouter>
				<PostsPage />
			</MemoryRouter>,
		);

		await userEvent.click(await screen.findByRole("button", { name: "Delete" }));

		await waitFor(() => expect(screen.queryByText("my post")).toBeNull());
		expect(deletePost).toHaveBeenCalledWith("testToken", "post123");
		expect(mockLogin).toHaveBeenCalledWith("newerToken");
	});

	test("It keeps the post if Delete is cancelled", async () => {
		deletePost.mockClear();
		getPosts.mockResolvedValue({
			posts: [
				{ _id: "post123", message: "my post", author: { _id: "user-1", username: "me" } },
			],
			token: "newToken",
		});
		vi.spyOn(window, "confirm").mockReturnValue(false);

		render(
			<MemoryRouter>
				<PostsPage />
			</MemoryRouter>,
		);

		await userEvent.click(await screen.findByRole("button", { name: "Delete" }));

		expect(screen.getByText("my post")).toBeTruthy();
		expect(deletePost).not.toHaveBeenCalled();
	});
});
