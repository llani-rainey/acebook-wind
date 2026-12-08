import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { useAuth } from "../../src/context/AuthContext";
import { MemoryRouter, useNavigate } from "react-router";
import { login } from "../../src/services/authentication";

import { LoginPage } from "../../src/pages/Login/LoginPage";

// Mocking React Router's useNavigate function
vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal();
  const navigateMock = vi.fn();
  const useNavigateMock = () => navigateMock; // Create a mock function for useNavigate
  return {
    ...actual,
    useNavigate: useNavigateMock,
  };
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

  const identifierInputEl = screen.getByLabelText("Email or username:");
  const passwordInputEl = screen.getByLabelText("Password:");
  const submitButtonEl = screen.getByRole("button");

  await user.type(identifierInputEl, "testUser");
  await user.type(passwordInputEl, "1234");
  await user.click(submitButtonEl);
}

describe("Login Page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    useAuth.mockReturnValue({ login: loginContextMock });
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );
  });

  test("allows a user to login", async () => {
    await completeLoginForm();
    expect(login).toHaveBeenCalledWith("testUser", "1234");
  });

  test("navigates to /posts on successful login", async () => {
    login.mockResolvedValue("secrettoken123");
    const navigateMock = useNavigate();
    await completeLoginForm();
    expect(navigateMock).toHaveBeenCalledWith("/posts");
  });

  test("shows an error message on unsuccessful login", async () => {
    login.mockRejectedValue(
      new Error("Email, username or password is incorrect"),
    );
    const navigateMock = useNavigate();
    await completeLoginForm();
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toEqual(
      "Email, username or password is incorrect",
    );
    expect(navigateMock).not.toHaveBeenCalled();
  });

  test("passes the token to the auth context on successful login", async () => {
    login.mockResolvedValue("secrettoken123");
    await completeLoginForm();
    expect(loginContextMock).toHaveBeenCalledWith("secrettoken123");
  });

  test("does not call the auth context login on unsuccessful login", async () => {
    login.mockRejectedValue(new Error("Error logging in"));
    await completeLoginForm();
    expect(loginContextMock).not.toHaveBeenCalled();
  });

  test("link to signup redirects to /signup", async () => {
    const loginLink = screen.getByRole("link", {
      name: "Don't have an account? Sign up here",
    });
    expect(loginLink).toHaveAttribute("href", "/signup");
  });
});
