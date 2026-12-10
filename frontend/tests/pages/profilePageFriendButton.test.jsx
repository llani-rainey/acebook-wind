import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter, Routes, Route } from "react-router";

import { ProfilePage } from "../../src/pages/Profile/ProfilePage";
import { addFriend, removeFriend } from "../../src/services/friends";

vi.mock("../../src/services/friends", () => ({
  addFriend: vi.fn(),
  removeFriend: vi.fn(),
}));

// Both the page and the button both read from the auth context.
vi.mock("../../src/context/AuthContext", () => ({
  useAuth: () => ({
    token: "testToken",
    userId: "user-1",
    login: (token) => localStorage.setItem("token", token),
  }),
}));

const OTHER_USER = {
  _id: "user-2",
  username: "desk_debbie",
  profileImage: "/images/fanStock.jpg",
};

function mockProfileFetch(user, isFriend) {
  window.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ user, isFriend }),
  });
}

// ProfilePage reads its :userId param from the route, so it needs to be
// rendered inside a matching <Route> — a bare MemoryRouter would leave
// useParams() empty and every profile would look like your own.
function renderPage(route) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/:userId" element={<ProfilePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ProfilePage friend button", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.removeItem("token");
  });

  afterEach(() => {
    localStorage.removeItem("token");
  });

  describe("visibility", () => {
    test("shows the button on another user's profile", async () => {
      mockProfileFetch(OTHER_USER, false);

      renderPage("/profile/user-2");
      await screen.findByText("desk_debbie");

      expect(
        screen.getByRole("button", { name: "Add friend" }),
      ).toBeInTheDocument();
    });

    test("hides the button on your own profile", async () => {
      mockProfileFetch(OTHER_USER, false);

      renderPage("/profile");
      await screen.findByText("desk_debbie");

      expect(
        screen.queryByRole("button", { name: /friend/i }),
      ).not.toBeInTheDocument();
    });

    test("hides the button when the route id matches your own user id", async () => {
      mockProfileFetch(OTHER_USER, false);

      renderPage("/profile/user-1");
      await screen.findByText("desk_debbie");

      expect(
        screen.queryByRole("button", { name: /friend/i }),
      ).not.toBeInTheDocument();
    });
  });

  describe("friendship status", () => {
    test("shows Remove friend when the API reports isFriend true", async () => {
      mockProfileFetch(OTHER_USER, true);

      renderPage("/profile/user-2");
      await screen.findByText("desk_debbie");

      expect(
        screen.getByRole("button", { name: "Remove friend" }),
      ).toBeInTheDocument();
    });

    test("shows Add friend when the API reports isFriend false", async () => {
      mockProfileFetch(OTHER_USER, false);

      renderPage("/profile/user-2");
      await screen.findByText("desk_debbie");

      expect(
        screen.getByRole("button", { name: "Add friend" }),
      ).toBeInTheDocument();
    });
  });

  describe("adding a friend", () => {
    test("calls addFriend with the token and the profile's id", async () => {
      addFriend.mockResolvedValue({
        message: "Friend added",
        friend: OTHER_USER,
        token: "newToken",
      });
      mockProfileFetch(OTHER_USER, false);

      renderPage("/profile/user-2");
      await screen.findByText("desk_debbie");

      await userEvent.click(screen.getByRole("button", { name: "Add friend" }));

      expect(addFriend).toHaveBeenCalledWith("testToken", "user-2");
    });

    test("flips the label to Remove friend after a successful add", async () => {
      addFriend.mockResolvedValue({
        message: "Friend added",
        friend: OTHER_USER,
        token: "newToken",
      });
      mockProfileFetch(OTHER_USER, false);

      renderPage("/profile/user-2");
      await screen.findByText("desk_debbie");

      await userEvent.click(screen.getByRole("button", { name: "Add friend" }));

      expect(
        await screen.findByRole("button", { name: "Remove friend" }),
      ).toBeInTheDocument();
    });
  });

  describe("removing a friend", () => {
    test("calls removeFriend with the token and the profile's id", async () => {
      removeFriend.mockResolvedValue({
        message: "Friend removed",
        friend: OTHER_USER,
        token: "newToken",
      });
      mockProfileFetch(OTHER_USER, true);

      renderPage("/profile/user-2");
      await screen.findByText("desk_debbie");

      await userEvent.click(
        screen.getByRole("button", { name: "Remove friend" }),
      );

      expect(removeFriend).toHaveBeenCalledWith("testToken", "user-2");
    });

    test("flips the label to Add friend after a successful remove", async () => {
      removeFriend.mockResolvedValue({
        message: "Friend removed",
        friend: OTHER_USER,
        token: "newToken",
      });
      mockProfileFetch(OTHER_USER, true);

      renderPage("/profile/user-2");
      await screen.findByText("desk_debbie");

      await userEvent.click(
        screen.getByRole("button", { name: "Remove friend" }),
      );

      expect(
        await screen.findByRole("button", { name: "Add friend" }),
      ).toBeInTheDocument();
    });
  });

  describe("failures", () => {
    test("displays the error message when the add fails", async () => {
      addFriend.mockRejectedValue(new Error("You are already friends"));
      mockProfileFetch(OTHER_USER, false);

      renderPage("/profile/user-2");
      await screen.findByText("desk_debbie");

      await userEvent.click(screen.getByRole("button", { name: "Add friend" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "You are already friends",
      );
    });
  });
});
