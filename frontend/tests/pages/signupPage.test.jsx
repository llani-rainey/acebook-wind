import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { MemoryRouter, useNavigate } from "react-router";
import { signup } from "../../src/services/authentication";

import { SignupPage } from "../../src/pages/Signup/SignupPage";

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

// Mocking the signup service
vi.mock("../../src/services/authentication", () => {
  const signupMock = vi.fn();
  return { signup: signupMock };
});

// Reusable function for filling out signup form
async function completeSignupForm(passwordsMatch) {
  const user = userEvent.setup();

  const emailInputEl = screen.getByLabelText("Email:");
  const usernameInputEl = screen.getByLabelText("Username:");
  const passwordInputEl = screen.getByLabelText("Password:");
  const passwordConfirmationInputEl =
    screen.getByLabelText("Confirm Password:");
  const submitButtonEl = screen.getByRole("button");

  await user.type(emailInputEl, "test@email.com");
  await user.type(passwordInputEl, "12345678");
  if (passwordsMatch) {
    await user.type(passwordConfirmationInputEl, "12345678");
  } else {
    await user.type(passwordConfirmationInputEl, "87654321");
  }
  await user.type(usernameInputEl, "testUser");
  await user.click(submitButtonEl);
}

describe("Signup Page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    render(
      <MemoryRouter>
        <SignupPage />
      </MemoryRouter>,
    );
  });

  test("allows a user to signup", async () => {
    await completeSignupForm(true);
    expect(signup).toHaveBeenCalledWith(
      "test@email.com",
      "12345678",
      "testUser",
    );
  });

  test("navigates to /login on successful signup", async () => {
    const navigateMock = useNavigate();
    await completeSignupForm(true);
    expect(navigateMock).toHaveBeenCalledWith("/login");
  });

  test("displays error message on unsuccessful signup", async () => {
    signup.mockRejectedValue(new Error("Error signing up"));
    await completeSignupForm(true);
    expect(await screen.findByRole("alert")).toHaveTextContent("Error signing up");
    const navigateMock = useNavigate();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  test("displays error message when passwords do not match", async () => {
    await completeSignupForm(false);
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    const navigateMock = useNavigate();
    expect(navigateMock).not.toHaveBeenCalled();
    expect(signup).not.toHaveBeenCalled();
  });

  test("displays a link to the login page", () => {
    const loginLink = screen.getByRole("link", {
      name: "Already have an account? Log in here",
    });
    expect(loginLink).toHaveAttribute("href", "/login");
  });
});
