import { Sidebar } from "../../src/components/Sidebar";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import "@testing-library/jest-dom/vitest";

describe("Sidebar", () => {
  beforeEach(() => {
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );
  });
  test("sidebar renders with expected links", () => {
    expect(screen.getByRole("link", { name: "Home" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Friends" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Profile" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "News" })).toBeInTheDocument();
  });

  test("home link points to /posts", () => {
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/posts",
    );
  });

  test("friends link points to /friends", () => {
    expect(screen.getByRole("link", { name: "Friends" })).toHaveAttribute(
      "href",
      "/friends",
    );
  });

  test("profile link points to /profile", () => {
    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute(
      "href",
      "/profile",
    );
  });

  test("news link points to /news", () => {
    expect(screen.getByRole("link", { name: "News" })).toHaveAttribute(
      "href",
      "/news",
    );
  });
});
