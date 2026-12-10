import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { MemoryRouter } from "react-router";

import { ProfilePage } from "../../src/pages/Profile/ProfilePage";
vi.mock("../../src/context/AuthContext", () => ({
      useAuth: () => ({
        token: "testToken",
        userId: "user-1",
      }),
    }));
describe("Profile Page", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.setItem("token", "testToken");
    window.URL.createObjectURL = vi.fn(
      () => "blob:http://localhost:5173/mock-preview"
    );
  });

  afterEach(() => {
    window.localStorage.removeItem("token");
  });

  test("displays the current username and default stock avatar", async () => {
    window.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        user: {
          username: "john",
          profileImage: "/images/fanStock.jpg",
          bio: "Hello there",
          interests: "Coding",
        },
      }),
    });

    render(
      <MemoryRouter initialEntries={["/profile"]}>
        <ProfilePage />
      </MemoryRouter>
    );

    expect(await screen.findByText("john")).not.toBeNull();
    const avatar = screen.getByAltText("john's avatar");
    expect(avatar.getAttribute("src")).toEqual("/images/fanStock.jpg");
  });

  test("shows a live preview when a new image is selected and uploads it on submit", async () => {
    window.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          user: {
            username: "john",
            profileImage: "/images/fanStock.jpg",
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          user: {
            username: "john",
            profileImage: "/uploads/new-avatar.png",
          },
        }),
      });

    render(
      <MemoryRouter initialEntries={["/profile"]}>
        <ProfilePage />
      </MemoryRouter>
    );
    await screen.findByText("john");

    const file = new File(["dummy-image-bytes"], "new-avatar.png", {
      type: "image/png",
    });
    const fileInput = document.querySelector('input[type="file"]');
    await userEvent.upload(fileInput, file);

    const avatar = screen.getByAltText("john's avatar");
    expect(avatar.getAttribute("src")).toEqual(
      "blob:http://localhost:5173/mock-preview"
    );

    const saveButton = screen.getByRole("button", { name: /save/i });
    await userEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText("Profile picture updated!")).not.toBeNull();
    });
    expect(avatar.getAttribute("src")).toContain("/uploads/new-avatar.png");
  });
});