// tests/components/NavBar.test.jsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { vi } from "vitest";

import  NavBar  from "../../src/components/NavBar/NavBar";
import { useAuth } from "../../src/context/AuthContext";

// Mocking the auth context so each test controls the login state
vi.mock("../../src/context/AuthContext", () => ({
	useAuth: vi.fn(),
}));

function renderNavBar({ isLoggedIn, logout = vi.fn(), path = "/" }) {
	useAuth.mockReturnValue({ isLoggedIn, logout });

	render(
		<MemoryRouter initialEntries={[path]}>
			<NavBar />
		</MemoryRouter>,
	);

	return { logout };
}

describe("NavBar", () => {
	describe("when logged out", () => {
		test("shows only the log in link on the sign up page", () => {
			renderNavBar({ isLoggedIn: false, path: "/signup" });

			const loginLink = screen.getByRole("link", { name: "Log in" });
			expect(loginLink.getAttribute("href")).toBe("/login");
			expect(screen.queryByRole("link", { name: "Sign up" })).toBeNull();
		});

		test("shows only the sign up link on the log in page", () => {
			renderNavBar({ isLoggedIn: false, path: "/login" });

			const signupLink = screen.getByRole("link", { name: "Sign up" });
			expect(signupLink.getAttribute("href")).toBe("/signup");
			expect(screen.queryByRole("link", { name: "Log in" })).toBeNull();
		});

		test("shows sign up and log in links on other pages", () => {
			renderNavBar({ isLoggedIn: false, path: "/" });

			const signupLink = screen.getByRole("link", { name: "Sign up" });
			const loginLink = screen.getByRole("link", { name: "Log in" });

			expect(signupLink.getAttribute("href")).toBe("/signup");
			expect(loginLink.getAttribute("href")).toBe("/login");
		});

		test.each(["/", "/signup", "/login"])(
			"does not show the home icon link (path: %s)",
			(path) => {
				renderNavBar({ isLoggedIn: false, path });

				// The logo (labelled "Home") is the only link to /posts
				const postsLinks = screen
					.getAllByRole("link")
					.filter((link) => link.getAttribute("href") === "/posts");

				expect(postsLinks).toHaveLength(1);
				expect(postsLinks[0].getAttribute("aria-label")).toBe("Home");
			},
		);

		test("does not show a log out button", () => {
			renderNavBar({ isLoggedIn: false });

			expect(screen.queryByRole("button", { name: "Log out" })).toBeNull();
		});
	});

	describe("when logged in", () => {
		test("shows a log out button", () => {
			renderNavBar({ isLoggedIn: true });

			expect(screen.getByRole("button", { name: "Log out" })).toBeTruthy();
		});

		test("does not show sign up or log in links", () => {
			renderNavBar({ isLoggedIn: true });

			expect(screen.queryByRole("link", { name: "Sign up" })).toBeNull();
			expect(screen.queryByRole("link", { name: "Log in" })).toBeNull();
		});

		test("still shows the home icon link", () => {
			renderNavBar({ isLoggedIn: true });

			const postsLinks = screen
				.getAllByRole("link")
				.filter((link) => link.getAttribute("href") === "/posts");

			// Logo + home icon
			expect(postsLinks).toHaveLength(2);
		});

		test("calls logout when the log out button is clicked", async () => {
			const user = userEvent.setup();
			const { logout } = renderNavBar({ isLoggedIn: true });

			await user.click(screen.getByRole("button", { name: "Log out" }));

			expect(logout).toHaveBeenCalledTimes(1);
		});
	});

	test.each([true, false])(
		"always shows the logo home link (isLoggedIn: %s)",
		(isLoggedIn) => {
			renderNavBar({ isLoggedIn });

			const homeLink = screen.getByRole("link", { name: "Home" });

			expect(homeLink.getAttribute("href")).toBe("/posts");
		},
	);
});
