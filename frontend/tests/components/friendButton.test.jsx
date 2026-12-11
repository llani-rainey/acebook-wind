import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";

import { FriendButton } from "../../src/components/FriendButton";
import { addFriend, removeFriend } from "../../src/services/friends";

// Mocking the friends service so no real backend call happens
vi.mock("../../src/services/friends", () => ({
  addFriend: vi.fn(),
  removeFriend: vi.fn(),
}));

// Mocking the auth context so the button can read the token and save
// the refreshed one. The fake login saves to localStorage, like the real one.
vi.mock("../../src/context/AuthContext", () => ({
  useAuth: () => ({
    token: "testToken",
    login: (token) => localStorage.setItem("token", token),
  }),
}));

const user = { _id: "friend123", username: "friendone" };

describe("FriendButton", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.removeItem("token");
  });

  afterEach(() => {
    localStorage.removeItem("token");
  });

  describe("rendering", () => {
    test("displays Add friend when the users are not friends", () => {
      render(<FriendButton user={user} isFriend={false} />);

      expect(
        screen.getByRole("button", { name: "Add friend" }),
      ).toBeInTheDocument();
    });

    test("displays Remove friend when the users are already friends", () => {
      render(<FriendButton user={user} isFriend={true} />);

      expect(
        screen.getByRole("button", { name: "Remove friend" }),
      ).toBeInTheDocument();
    });
  });

  describe("adding", () => {
    test("calls addFriend with the token and the user's id", async () => {
      addFriend.mockResolvedValue({
        message: "Friend added",
        friend: user,
        token: "newToken",
      });

      render(<FriendButton user={user} isFriend={false} />);
      await userEvent.click(screen.getByRole("button", { name: "Add friend" }));

      expect(addFriend).toHaveBeenCalledWith("testToken", "friend123");
    });

    test("saves the refreshed token through the auth context", async () => {
      addFriend.mockResolvedValue({
        message: "Friend added",
        friend: user,
        token: "newToken",
      });

      render(<FriendButton user={user} isFriend={false} />);
      await userEvent.click(screen.getByRole("button", { name: "Add friend" }));

      expect(localStorage.getItem("token")).toEqual("newToken");
    });

    test("flips the label to Remove friend after a successful add", async () => {
      addFriend.mockResolvedValue({
        message: "Friend added",
        friend: user,
        token: "newToken",
      });

      render(<FriendButton user={user} isFriend={false} />);
      await userEvent.click(screen.getByRole("button", { name: "Add friend" }));

      expect(
        await screen.findByRole("button", { name: "Remove friend" }),
      ).toBeInTheDocument();
    });

    test("calls onChanged with the user and the new status", async () => {
      addFriend.mockResolvedValue({
        message: "Friend added",
        friend: user,
        token: "newToken",
      });
      const onChanged = vi.fn();

      render(<FriendButton user={user} isFriend={false} onChanged={onChanged} />);
      await userEvent.click(screen.getByRole("button", { name: "Add friend" }));

      expect(onChanged).toHaveBeenCalledWith(user, true);
    });

    test("does not call onChanged when no callback is passed", async () => {
      addFriend.mockResolvedValue({
        message: "Friend added",
        friend: user,
        token: "newToken",
      });

      render(<FriendButton user={user} isFriend={false} />);
      await userEvent.click(screen.getByRole("button", { name: "Add friend" }));

      expect(
        await screen.findByRole("button", { name: "Remove friend" }),
      ).toBeInTheDocument();
    });
  });

  describe("removing", () => {
    test("calls removeFriend with the token and the user's id", async () => {
      removeFriend.mockResolvedValue({
        message: "Friend removed",
        friend: user,
        token: "newToken",
      });

      render(<FriendButton user={user} isFriend={true} />);
      await userEvent.click(
        screen.getByRole("button", { name: "Remove friend" }),
      );

      expect(removeFriend).toHaveBeenCalledWith("testToken", "friend123");
    });

    test("flips the label to Add friend after a successful remove", async () => {
      removeFriend.mockResolvedValue({
        message: "Friend removed",
        friend: user,
        token: "newToken",
      });

      render(<FriendButton user={user} isFriend={true} />);
      await userEvent.click(
        screen.getByRole("button", { name: "Remove friend" }),
      );

      expect(
        await screen.findByRole("button", { name: "Add friend" }),
      ).toBeInTheDocument();
    });

    test("calls onChanged with the user and false after a remove", async () => {
      removeFriend.mockResolvedValue({
        message: "Friend removed",
        friend: user,
        token: "newToken",
      });
      const onChanged = vi.fn();

      render(<FriendButton user={user} isFriend={true} onChanged={onChanged} />);
      await userEvent.click(
        screen.getByRole("button", { name: "Remove friend" }),
      );

      expect(onChanged).toHaveBeenCalledWith(user, false);
    });
  });

  describe("failures", () => {
    test("displays the server's error message when adding fails", async () => {
      addFriend.mockRejectedValue(new Error("You are already friends"));

      render(<FriendButton user={user} isFriend={false} />);
      await userEvent.click(screen.getByRole("button", { name: "Add friend" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "You are already friends",
      );
    });

    test("displays the server's error message when removing fails", async () => {
      removeFriend.mockRejectedValue(new Error("User not found"));

      render(<FriendButton user={user} isFriend={true} />);
      await userEvent.click(
        screen.getByRole("button", { name: "Remove friend" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent("User not found");
    });

    test("keeps the label unchanged after a failed add", async () => {
      addFriend.mockRejectedValue(new Error("Something went wrong"));

      render(<FriendButton user={user} isFriend={false} />);
      await userEvent.click(screen.getByRole("button", { name: "Add friend" }));

      await screen.findByRole("alert");
      expect(
        screen.getByRole("button", { name: "Add friend" }),
      ).toBeInTheDocument();
    });

    test("does not call onChanged when the request fails", async () => {
      addFriend.mockRejectedValue(new Error("Something went wrong"));
      const onChanged = vi.fn();

      render(<FriendButton user={user} isFriend={false} onChanged={onChanged} />);
      await userEvent.click(screen.getByRole("button", { name: "Add friend" }));

      await screen.findByRole("alert");
      expect(onChanged).not.toHaveBeenCalled();
    });
  });
});
