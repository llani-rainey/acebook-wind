import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router";

import { UserSearch } from "../../src/components/UserSearch";
import { searchUsers } from "../../src/services/users";
import { useAuth } from "../../src/context/AuthContext";

vi.mock("../../src/services/users", () => ({
  searchUsers: vi.fn(),
}));

vi.mock("../../src/context/AuthContext", () => ({
  useAuth: vi.fn(),
}));

const loginMock = vi.fn();

// The results contain Links, so the component needs a router
function renderSearch() {
  return render(
    <MemoryRouter>
      <UserSearch />
    </MemoryRouter>,
  );
}

async function search(text) {
  await userEvent.type(screen.getByRole("searchbox"), text);
  await userEvent.click(screen.getByRole("button", { name: "Search" }));
}

describe("UserSearch", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    useAuth.mockReturnValue({ token: "testToken", login: loginMock });
  });

  test("searches with the token and the typed text", async () => {
    searchUsers.mockResolvedValue({ users: [], token: "newToken" });

    renderSearch();
    await search("deb");

    expect(searchUsers).toHaveBeenCalledWith("testToken", "deb");
  });

  test("shows matching users with links to their profiles", async () => {
    searchUsers.mockResolvedValue({
      users: [{ _id: "user-2", username: "desk_debbie" }],
      token: "newToken",
    });

    renderSearch();
    await search("deb");

    const link = await screen.findByRole("link", { name: "desk_debbie" });
    expect(link).toHaveAttribute("href", "/profile/user-2");
  });

  test("saves the refreshed token through the auth context", async () => {
    searchUsers.mockResolvedValue({ users: [], token: "newToken" });

    renderSearch();
    await search("deb");

    expect(loginMock).toHaveBeenCalledWith("newToken");
  });

  test("shows a message when no users match", async () => {
    searchUsers.mockResolvedValue({ users: [], token: "newToken" });

    renderSearch();
    await search("zzzz");

    expect(await screen.findByText("No users found")).toBeInTheDocument();
  });

  test("does not show the no users message before searching", () => {
    renderSearch();

    expect(screen.queryByText("No users found")).not.toBeInTheDocument();
  });

  test("shows an error message when the search fails", async () => {
    searchUsers.mockRejectedValue(new Error("Unable to search users, please try again"));

    renderSearch();
    await search("deb");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to search users, please try again",
    );
    expect(screen.queryByText("No users found")).not.toBeInTheDocument();
  });

  test("does not search when the box is empty", async () => {
    renderSearch();

    await userEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(searchUsers).not.toHaveBeenCalled();
  });
});