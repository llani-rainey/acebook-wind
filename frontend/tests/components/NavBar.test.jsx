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

function renderNavBar({ isLoggedIn, logout = vi.fn() }) {
	useAuth.mockReturnValue({ isLoggedIn, logout });

	render(
		<MemoryRouter>
			<NavBar />
		</MemoryRouter>,
	);

	return { logout };
}

describe("NavBar", () => {
	describe("when logged out", () => {
		test("shows sign up and log in links", () => {
			renderNavBar({ isLoggedIn: false });

			const signupLink = screen.getByRole("link", { name: "Sign up" });
			const loginLink = screen.getByRole("link", { name: "Log in" });

			expect(signupLink.getAttribute("href")).toBe("/signup");
			expect(loginLink.getAttribute("href")).toBe("/login");
		});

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

		test("calls logout when the log out button is clicked", async () => {
			const user = userEvent.setup();
			const { logout } = renderNavBar({ isLoggedIn: true });

			await user.click(screen.getByRole("button", { name: "Log out" }));

			expect(logout).toHaveBeenCalledTimes(1);
		});
	});

	test.each([true, false])(
		"always shows the home link (isLoggedIn: %s)",
		(isLoggedIn) => {
			renderNavBar({ isLoggedIn });

			const homeLink = screen.getByRole("link", { name: "Home" });

			expect(homeLink.getAttribute("href")).toBe("/posts");
		},
	);
});
