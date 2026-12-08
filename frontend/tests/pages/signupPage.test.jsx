import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

import { MemoryRouter, useNavigate } from "react-router";
import { signup } from "../../src/services/authentication";

import { SignupPage } from "../../src/pages/Signup/SignupPage";

// Mocking React Router's useNavigate function and Link component
vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal();
  const navigateMock = vi.fn();
  const useNavigateMock = () => navigateMock; // Create a mock function for useNavigate
  return { ...actual, useNavigate: useNavigateMock };
});

// Mocking the signup service
vi.mock("../../src/services/authentication", () => {
  const signupMock = vi.fn();
  return { signup: signupMock };
});

// Renders inside a MemoryRouter as we are testing a link
function renderSignupPage() {
  return render(
    <MemoryRouter>
      <SignupPage />
    </MemoryRouter>
  );
}

// Reusable function for filling out signup form
async function completeSignupForm() {
  const user = userEvent.setup();

  const emailInputEl = screen.getByLabelText("Email:");
  const usernameInputEl = screen.getByLabelText("Username:");
  const passwordInputEl = screen.getByLabelText("Password:");
  const submitButtonEl = screen.getByRole("submit-button");

  await user.type(emailInputEl, "test@email.com");
  await user.type(passwordInputEl, "1234");
  await user.type(usernameInputEl, "testUser")
  await user.click(submitButtonEl);
}

describe("Signup Page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("allows a user to signup", async () => {
    renderSignupPage();

    await completeSignupForm();

    expect(signup).toHaveBeenCalledWith("test@email.com", "1234", "testUser");
  });

  test("navigates to /login on successful signup", async () => {
    renderSignupPage();

    const navigateMock = useNavigate();

    await completeSignupForm();

    expect(navigateMock).toHaveBeenCalledWith("/login");
  });

  test("shows an error message on unsuccessful signup", async () => {
    renderSignupPage();

    signup.mockRejectedValue(new Error("That email is already taken"));
    const navigateMock = useNavigate();

    await completeSignupForm();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toEqual("That email is already taken");
    expect(navigateMock).not.toHaveBeenCalled();
  });

  test("displays a login link", () => {
    renderSignupPage();

    const loginLink = screen.getByText("Log In");
    expect(loginLink.getAttribute("href")).toEqual("/login");
  });
});
