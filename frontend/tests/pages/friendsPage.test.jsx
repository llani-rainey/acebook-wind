import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router";

import { FriendsPage } from "../../src/pages/Friends/FriendsPage";
import { getFriends, removeFriend } from "../../src/services/friends";
import { useAuth } from "../../src/context/AuthContext";

// Mocking the friends service. The page only calls getFriends; the card's
// button calls removeFriend, which is mocked so the toggle stays local.
vi.mock("../../src/services/friends", () => ({
  getFriends: vi.fn(),
  removeFriend: vi.fn(),
}));

vi.mock("../../src/context/AuthContext", () => ({
  useAuth: vi.fn(),
}));

// Only useNavigate is mocked, so the real Link is spread back in from the
// actual module. The mock function is hoisted so a test can assert on calls.
const navigateMock = vi.fn();
vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigateMock };
});

function makeFriend(id, username) {
  return { _id: id, username, profileImage: `/images/fans/${id}.jpg` };
}

function renderPage() {
  return render(
    <MemoryRouter>
      <FriendsPage />
    </MemoryRouter>,
  );
}

describe("Friends Page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    useAuth.mockReturnValue({ token: "testToken", login: vi.fn() });
  });

  // The cards are sorted alphabetically, so the first button on screen is
  // not necessarily the first friend in the mock data.
  function clickRemoveFor(username) {
    const card = screen
      .getAllByRole("article")
      .find((article) => article.textContent.includes(username));
    return userEvent.click(
      within(card).getByRole("button", { name: "Remove friend" }),
    );
  }

  describe("loading", () => {
    test("displays a loading message while the request is in flight", () => {
      getFriends.mockReturnValue(new Promise(() => {}));

      renderPage();

      expect(screen.getByText("Loading friends...")).toBeInTheDocument();
    });

    test("replaces the loading message once the friends arrive", async () => {
      getFriends.mockResolvedValue({
        friends: [makeFriend("1", "desk_debbie")],
        token: "newToken",
      });

      renderPage();

      await screen.findByText("desk_debbie");
      expect(screen.queryByText("Loading friends...")).not.toBeInTheDocument();
    });
  });

  describe("fetching", () => {
    test("displays a card for each friend returned", async () => {
      getFriends.mockResolvedValue({
        friends: [makeFriend("1", "desk_debbie"), makeFriend("2", "usb_uma")],
        token: "newToken",
      });

      renderPage();

      expect(await screen.findByText("desk_debbie")).toBeInTheDocument();
      expect(screen.getByText("usb_uma")).toBeInTheDocument();
    });

    test("requests the friends with the token from the auth context", async () => {
      getFriends.mockResolvedValue({ friends: [], token: "newToken" });

      renderPage();

      await screen.findByText("You haven't added any friends yet.");
      expect(getFriends).toHaveBeenCalledWith("testToken");
    });

    test("saves the refreshed token through the auth context", async () => {
      const loginMock = vi.fn();
      useAuth.mockReturnValue({ token: "testToken", login: loginMock });
      getFriends.mockResolvedValue({
        friends: [makeFriend("1", "desk_debbie")],
        token: "newToken",
      });

      renderPage();
      await screen.findByText("desk_debbie");

      expect(loginMock).toHaveBeenCalledWith("newToken");
    });

    test("navigates to login when there is no token", () => {
      useAuth.mockReturnValue({ token: null, login: vi.fn() });

      renderPage();

      expect(navigateMock).toHaveBeenCalledWith("/login");
      expect(getFriends).not.toHaveBeenCalled();
    });
  });

  describe("sorting", () => {
    test("displays friends alphabetically by username", async () => {
      getFriends.mockResolvedValue({
        friends: [
          makeFriend("1", "tower_terry"),
          makeFriend("2", "box_bertie"),
          makeFriend("3", "clip_clara"),
        ],
        token: "newToken",
      });

      renderPage();
      await screen.findByText("tower_terry");

      const names = screen
        .getAllByRole("link")
        .map((link) => link.textContent);
      expect(names).toEqual(["box_bertie", "clip_clara", "tower_terry"]);
    });

    test("does not mutate the array the service returned", async () => {
      const friends = [
        makeFriend("1", "tower_terry"),
        makeFriend("2", "box_bertie"),
      ];
      getFriends.mockResolvedValue({ friends, token: "newToken" });

      renderPage();
      await screen.findByText("tower_terry");

      expect(friends[0].username).toEqual("tower_terry");
    });
  });

  describe("removing a friend", () => {
    test("removes the card once the removal succeeds", async () => {
      removeFriend.mockResolvedValue({
        message: "Friend removed",
        friend: makeFriend("1", "desk_debbie"),
        token: "newToken",
      });
      getFriends.mockResolvedValue({
        friends: [makeFriend("1", "desk_debbie"), makeFriend("2", "usb_uma")],
        token: "newToken",
      });

      renderPage();
      await screen.findByText("desk_debbie");

      await clickRemoveFor("desk_debbie");

      expect(await screen.findByText("usb_uma")).toBeInTheDocument();
      expect(screen.queryByText("desk_debbie")).not.toBeInTheDocument();
      expect(screen.getAllByRole("article")).toHaveLength(1);
    });

    test("falls back to the empty state when the last friend is removed", async () => {
      removeFriend.mockResolvedValue({
        message: "Friend removed",
        friend: makeFriend("1", "desk_debbie"),
        token: "newToken",
      });
      getFriends.mockResolvedValue({
        friends: [makeFriend("1", "desk_debbie")],
        token: "newToken",
      });

      renderPage();
      await screen.findByText("desk_debbie");

      await clickRemoveFor("desk_debbie");

      expect(
        await screen.findByText("You haven't added any friends yet."),
      ).toBeInTheDocument();
      expect(screen.queryAllByRole("article")).toHaveLength(0);
    });

    test("keeps the card when the removal fails", async () => {
      removeFriend.mockRejectedValue(new Error("User not found"));
      getFriends.mockResolvedValue({
        friends: [makeFriend("1", "desk_debbie")],
        token: "newToken",
      });

      renderPage();
      await screen.findByText("desk_debbie");

      await userEvent.click(
        screen.getByRole("button", { name: "Remove friend" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "User not found",
      );
      expect(screen.getByText("desk_debbie")).toBeInTheDocument();
    });
  });

  describe("empty state", () => {
    test("displays a message when there are no friends", async () => {
      getFriends.mockResolvedValue({ friends: [], token: "newToken" });

      renderPage();

      expect(
        await screen.findByText("You haven't added any friends yet."),
      ).toBeInTheDocument();
    });

    test("displays no cards when there are no friends", async () => {
      getFriends.mockResolvedValue({ friends: [], token: "newToken" });

      renderPage();
      await screen.findByText("You haven't added any friends yet.");

      expect(screen.queryAllByRole("article")).toHaveLength(0);
    });
  });

  describe("errors", () => {
    test("displays an error message when the request fails", async () => {
      getFriends.mockRejectedValue(new Error("Unable to fetch friends"));

      renderPage();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Unable to fetch friends",
      );
    });

    test("does not display the empty state alongside an error", async () => {
      getFriends.mockRejectedValue(new Error("Unable to fetch friends"));

      renderPage();
      await screen.findByRole("alert");

      expect(
        screen.queryByText("You haven't added any friends yet."),
      ).not.toBeInTheDocument();
    });
  });
});