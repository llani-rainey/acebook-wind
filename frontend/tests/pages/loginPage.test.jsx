import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

import { useAuth } from "../../src/context/AuthContext";
import { useNavigate } from "react-router";
import { login } from "../../src/services/authentication";

import { LoginPage } from "../../src/pages/Login/LoginPage";

// Mocking React Router's useNavigate function
vi.mock("react-router", () => {
	const navigateMock = vi.fn();
	const useNavigateMock = () => navigateMock; // Create a mock function for useNavigate
	return { useNavigate: useNavigateMock };
});

// Mocking the login service
vi.mock("../../src/services/authentication", () => {
	const loginMock = vi.fn();
	return { login: loginMock };
});

// Mocking the Auth Context
vi.mock("../../src/context/AuthContext", () => ({
	useAuth: vi.fn(),
}));

const loginContextMock = vi.fn();

// Reusable function for filling out login form
async function completeLoginForm() {
	const user = userEvent.setup();

	const emailInputEl = screen.getByLabelText("Email:");
	const passwordInputEl = screen.getByLabelText("Password:");
	const usernameInputEl = screen.getByLabelText("Username:");
	const submitButtonEl = screen.getByRole("submit-button");

	await user.type(emailInputEl, "test@email.com");
	await user.type(passwordInputEl, "1234");
	await user.type(usernameInputEl, "testUser");
	await user.click(submitButtonEl);
}

describe("Login Page", () => {
	beforeEach(() => {
		vi.resetAllMocks();
		useAuth.mockReturnValue({ login: loginContextMock });
	});

	test("allows a user to login", async () => {
		render(<LoginPage />);

		await completeLoginForm();

		expect(login).toHaveBeenCalledWith("test@email.com", "1234", "testUser");
	});

	test("navigates to /posts on successful login", async () => {
		render(<LoginPage />);

		login.mockResolvedValue("secrettoken123");
		const navigateMock = useNavigate();

		await completeLoginForm();

		expect(navigateMock).toHaveBeenCalledWith("/posts");
	});

	test("navigates to /login on unsuccessful login", async () => {
		render(<LoginPage />);

		login.mockRejectedValue(new Error("Error logging in"));
		const navigateMock = useNavigate();

		await completeLoginForm();

		expect(navigateMock).toHaveBeenCalledWith("/login");
	});

	test("passes the token to the auth context on successful login", async () => {
		render(<LoginPage />);

		login.mockResolvedValue("secrettoken123");

		await completeLoginForm();

		expect(loginContextMock).toHaveBeenCalledWith("secrettoken123");
	});

	test("does not call the auth context login on unsuccessful login", async () => {
		render(<LoginPage />);

		login.mockRejectedValue(new Error("Error logging in"));

		await completeLoginForm();

		expect(loginContextMock).not.toHaveBeenCalled();
	});
});
