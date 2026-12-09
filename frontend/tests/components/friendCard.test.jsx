import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router";

import { FriendCard } from "../../src/components/FriendCard";
import { addFriend, removeFriend } from "../../src/services/friends";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

// The card is presentational, but it mounts a real FriendButton, so the
// service is mocked to keep the toggle from reaching a backend.
vi.mock("../../src/services/friends", () => ({
  addFriend: vi.fn(),
  removeFriend: vi.fn(),
}));

vi.mock("../../src/context/AuthContext", () => ({
  useAuth: () => ({
    token: "testToken",
    login: (token) => localStorage.setItem("token", token),
  }),
}));

// The card contains a Link, so it needs a router to render inside.
function renderCard(friend, onChanged) {
  return render(
    <MemoryRouter>
      <FriendCard friend={friend} onChanged={onChanged} />
    </MemoryRouter>,
  );
}

const friend = {
  _id: "friend123",
  username: "desk_debbie",
  profileImage: "/images/fans/desk.jpg",
};

describe("FriendCard", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.removeItem("token");
  });

  afterEach(() => {
    localStorage.removeItem("token");
  });

  describe("rendering", () => {
    test("displays the friend's username", () => {
      renderCard(friend);

      expect(screen.getByText("desk_debbie")).toBeInTheDocument();
    });

    test("displays the friend's profile picture", () => {
      renderCard(friend);

      expect(screen.getByRole("img")).toHaveAttribute(
        "src",
        "/images/fans/desk.jpg",
      );
    });

    test("uses the username as the avatar's alt text", () => {
      renderCard(friend);

      expect(screen.getByRole("img")).toHaveAttribute(
        "alt",
        "desk_debbie",
      );
    });

    test("links the username to the friend's profile", () => {
      renderCard(friend);

      expect(
        screen.getByRole("link", { name: "desk_debbie" }),
      ).toHaveAttribute("href", "/profile/friend123");
    });
  });

  describe("avatar resolution", () => {
    test("prefixes an uploaded image with the backend url", () => {
      renderCard({ ...friend, profileImage: "/uploads/abc123.png" });

      expect(screen.getByRole("img")).toHaveAttribute(
        "src",
        `${BACKEND_URL}/uploads/abc123.png`,
      );
    });

    test("falls back to the stock avatar when there is no profile image", () => {
      renderCard({ ...friend, profileImage: undefined });

      expect(screen.getByRole("img")).toHaveAttribute(
        "src",
        "/images/fanStock.jpg",
      );
    });

    test("falls back to the stock avatar when the profile image is empty", () => {
      renderCard({ ...friend, profileImage: "" });

      expect(screen.getByRole("img")).toHaveAttribute(
        "src",
        "/images/fanStock.jpg",
      );
    });

    test("does not prefix a stock image path with the backend url", () => {
      renderCard(friend);

      expect(screen.getByRole("img")).not.toHaveAttribute("src", /^http/);
    });
  });

  describe("friend button", () => {
    test("offers to remove the friend, since a card is always a friend", () => {
      renderCard(friend);

      expect(
        screen.getByRole("button", { name: "Remove friend" }),
      ).toBeInTheDocument();
    });

    test("calls removeFriend with the friend's id", async () => {
      removeFriend.mockResolvedValue({
        message: "Friend removed",
        friend,
        token: "newToken",
      });

      renderCard(friend);
      await userEvent.click(
        screen.getByRole("button", { name: "Remove friend" }),
      );

      expect(removeFriend).toHaveBeenCalledWith("testToken", "friend123");
    });

    test("passes onChanged up to the page with the new status", async () => {
      removeFriend.mockResolvedValue({
        message: "Friend removed",
        friend,
        token: "newToken",
      });
      const onChanged = vi.fn();

      renderCard(friend, onChanged);
      await userEvent.click(
        screen.getByRole("button", { name: "Remove friend" }),
      );

      expect(onChanged).toHaveBeenCalledWith(friend, false);
    });

    test("saves the refreshed token through the auth context", async () => {
      removeFriend.mockResolvedValue({
        message: "Friend removed",
        friend,
        token: "newToken",
      });

      renderCard(friend);
      await userEvent.click(
        screen.getByRole("button", { name: "Remove friend" }),
      );

      expect(localStorage.getItem("token")).toEqual("newToken");
    });

    test("surfaces an error from the button inside the card", async () => {
      removeFriend.mockRejectedValue(new Error("User not found"));

      renderCard(friend);
      await userEvent.click(
        screen.getByRole("button", { name: "Remove friend" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "User not found",
      );
    });
  });
});
