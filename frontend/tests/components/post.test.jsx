import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import Post from "../../src/components/Post";
import { getComments } from "../../src/services/comments";

vi.mock("../../src/services/comments");

vi.mock("../../src/context/AuthContext", () => ({
	useAuth: () => ({
		userId: "user-1",
		login: (token) => localStorage.setItem("token", token),
	}),
}));

describe("Post", () => {
	test("displays the message as an article", () => {
		const testPost = { _id: "123", message: "test message" };

		render(
			<MemoryRouter>
				<Post post={testPost} />
			</MemoryRouter>
		);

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

		render(
			<MemoryRouter>
				<Post post={testPost} />
			</MemoryRouter>
		);

		expect(screen.getByText("sarah")).not.toBeNull();
		expect(screen.getByText("hello with avatar")).not.toBeNull();

		const avatar = screen.getByAltText("sarah");
		expect(avatar.getAttribute("src")).toContain("/uploads/sarah-123.png");
	});

	test("falls back to the default stock avatar and Unknown User when author is missing", () => {
		const testPost = { _id: "125", message: "legacy post" };

		render(
			<MemoryRouter>
				<Post post={testPost} />
			</MemoryRouter>
		);

		expect(screen.getByText("Unknown User")).not.toBeNull();

		const avatar = screen.getByAltText("User");
		expect(avatar.getAttribute("src")).toEqual("/images/fanStock.jpg");
	});

	test("calls onLike with the post id when the like button is clicked", async () => {
		const onLike = vi.fn();
		const post = { _id: "post123", message: "Hello", likes: [] };

		render(
			<MemoryRouter>
				<Post post={post} onLike={onLike} />
			</MemoryRouter>
		);

		await userEvent.click(screen.getByRole("button", { name: "Like post" }));

		expect(onLike).toHaveBeenCalledWith("post123");
	});

	describe("Post like counter", () => {
		test("does not show a like counter when there are no likes", () => {
			const post = { _id: "post123", likes: [] };

			render(
				<MemoryRouter>
					<Post post={post} />
				</MemoryRouter>,
			);

			expect(screen.queryByText("0")).not.toBeInTheDocument();
		});

		test("shows the total number of likes", () => {
			const post = { _id: "post123", likes: ["user1", "user2", "user3"] };

			render(
				<MemoryRouter>
					<Post post={post} />
				</MemoryRouter>,
			);

			expect(screen.getByText("3")).toHaveClass("like-counter");
		});

		test("does not crash when likes is missing", () => {
			const post = { _id: "post123" };

			render(
				<MemoryRouter>
					<Post post={post} />
				</MemoryRouter>,
			);

			expect(screen.queryByText(/^\d+$/)).not.toBeInTheDocument();
		});
	});

	test("shows a comments section for the post", async () => {
		localStorage.setItem("token", "testToken");

		getComments.mockResolvedValue({
			comments: [
				{ _id: "c1", body: "a comment", author: { username: "alice" } },
			],
			token: "newToken",
		});

		render(
			<MemoryRouter>
				<Post post={{ _id: "123", message: "test message" }} />
			</MemoryRouter>
		);

		expect(await screen.findByText("a comment")).toBeTruthy();
		expect(getComments).toHaveBeenCalledWith("testToken", "123");
	});

	test("displays how long ago the post was created", () => {
		const now = new Date("2026-12-09T10:00:00Z").getTime();
		const createdAt = new Date(now - 5 * 60 * 1000).toISOString();

		const testPost = {
			_id: "126",
			message: "A post with a timestamp",
			createdAt,
			author: {
				username: "sarah",
				profileImage: "/images/fanStock.jpg",
			},
		};

		render(
			<MemoryRouter>
				<Post post={testPost} now={now} />
			</MemoryRouter>
		);

		const timestamp = screen.getByText("5 minutes ago");

		expect(timestamp).not.toBeNull();
		expect(timestamp.tagName).toBe("TIME");
		expect(timestamp.getAttribute("datetime")).toBe(createdAt);
		expect(timestamp.getAttribute("title")).toBe(
			new Date(createdAt).toLocaleString(),
		);
	});

	describe("Post delete button", () => {
		test("shows a Delete button on your own post", () => {
			const post = {
				_id: "post123",
				message: "my post",
				author: { _id: "user-1", username: "me" },
			};

			render(
				<MemoryRouter>
					<Post post={post} />
				</MemoryRouter>
			);

			expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
		});

		test("does not show a Delete button on someone else's post", () => {
			const post = {
				_id: "post123",
				message: "their post",
				author: { _id: "user-2", username: "them" },
			};

			render(
				<MemoryRouter>
					<Post post={post} />
				</MemoryRouter>,
			);

			expect(
				screen.queryByRole("button", { name: "Delete" }),
			).not.toBeInTheDocument();
		});

		test("calls onDelete with the post id when Delete is clicked", async () => {
			const onDelete = vi.fn();
			const post = {
				_id: "post123",
				message: "my post",
				author: { _id: "user-1", username: "me" },
			};

			render(
				<MemoryRouter>
					<Post post={post} onDelete={onDelete} />
				</MemoryRouter>,
			);

			await userEvent.click(screen.getByRole("button", { name: "Delete" }));

			expect(onDelete).toHaveBeenCalledWith("post123");
		});
    
    test("links the author's username and profile picture to their profile", () => {
    const testPost = {
      _id: "post-123",
      message: "A post from Sarah",
      author: {
        _id: "user-456",
        username: "sarah",
        profileImage: "/images/sarah.png",
      },
    };

    render(
      <MemoryRouter>
        <Post post={testPost} />
      </MemoryRouter>
    );

    const usernameLink = screen.getByText("sarah", {
      selector: "a",
    });

    const avatar = screen.getByAltText("sarah");
    const avatarLink = avatar.closest("a");

    expect(usernameLink.getAttribute("href")).toBe(
      "/profile/user-456"
    );

    expect(avatarLink.getAttribute("href")).toBe(
      "/profile/user-456"
    );
  });
});
});
