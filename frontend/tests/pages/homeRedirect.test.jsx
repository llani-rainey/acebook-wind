import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { vi } from "vitest";

import { useAuth } from "../../src/context/AuthContext";
import { HomeRedirect } from "../../src/pages/Home/HomeRedirect";

// Mocking the Auth Context
vi.mock("../../src/context/AuthContext", () => ({
  useAuth: vi.fn(),
}));

// The homepage is now just a redirect, so we render it inside a
// router with stub routes and assert where we end up.
function renderApp() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/signup" element={<div>Signup Page</div>} />
        <Route path="/login" element={<div>Login Page</div>} />
        <Route path="/posts" element={<div>Posts Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Home Redirect", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("redirects an unauthenticated user to the signup page", () => {
    useAuth.mockReturnValue({ isLoggedIn: false });

    renderApp();

    expect(screen.getByText("Signup Page")).toBeDefined();
  });

  test("redirects an authenticated user to their feed", () => {
    useAuth.mockReturnValue({ isLoggedIn: true });

    renderApp();

    expect(screen.getByText("Posts Page")).toBeDefined();
  });
});