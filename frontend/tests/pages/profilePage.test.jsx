
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { MemoryRouter, Routes, Route } from "react-router";

import { ProfilePage } from "../../src/pages/Profile/ProfilePage";

vi.mock("../../src/context/AuthContext", () => ({
  useAuth: () => ({
    token: "testToken",
    userId: "user-1",
  }),
}));

// Keep profile tests focused on the profile and posts.
vi.mock("../../src/components/Comments", () => ({
  default: () => null,
}));

const mockUser = {
  _id: "user-1",
  username: "john",
  profileImage: "/images/fanStock.jpg",
  bio: "Hello there",
  interests: "Coding, chess and reading",
};

const mockPosts = [
  {
    _id: "post-1",
    message: "My first post",
    author: {
      _id: "user-1",
      username: "john",
      profileImage: "/images/fanStock.jpg",
    },
    likes: [],
  },
  {
    _id: "post-2",
    message: "My second post",
    author: {
      _id: "user-1",
      username: "john",
      profileImage: "/images/fanStock.jpg",
    },
    likes: [],
  },
  {
    _id: "post-3",
    message: "My third post",
    author: {
      _id: "user-1",
      username: "john",
      profileImage: "/images/fanStock.jpg",
    },
    likes: [],
  },
];

function mockResponse(data, ok = true) {
  return {
    ok,
    json: async () => data,
  };
}

function mockProfileFetch({
  user = mockUser,
  posts = [],
} = {}) {
  window.fetch = vi.fn()
    .mockResolvedValueOnce(mockResponse({ user }))
    .mockResolvedValueOnce(mockResponse({ posts }));
}

function renderProfile(path = "/profile") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/:userId" element={<ProfilePage />} />
      </Routes>
    </MemoryRouter>
  );
}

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

  test("displays the current username and profile avatar", async () => {
    mockProfileFetch();

    renderProfile();

    expect(
      await screen.findByRole("heading", { name: "john" })
    ).toBeTruthy();

    const avatar = screen.getByAltText("john's avatar");

    expect(avatar.getAttribute("src")).toEqual(
      "/images/fanStock.jpg"
    );
  });

  test("displays the user's bio and interests", async () => {
    mockProfileFetch();

    renderProfile();

    expect(await screen.findByText("Hello there")).toBeTruthy();

    expect(
      screen.getByText("Coding, chess and reading")
    ).toBeTruthy();
  });

  test("shows a message when the user has no interests", async () => {
    mockProfileFetch({
      user: { ...mockUser, interests: "" },
    });

    renderProfile();

    expect(
      await screen.findByText("No interests added yet.")
    ).toBeTruthy();
  });

  test("allows the profile owner to edit and save their bio", async () => {
    const user = userEvent.setup();

    mockProfileFetch();

    window.fetch.mockResolvedValueOnce(
      mockResponse({
        user: {
          ...mockUser,
          bio: "My updated bio",
        },
      })
    );

    renderProfile();

    await screen.findByText("Hello there");

    await user.click(
      screen.getByRole("button", { name: "Edit Bio" })
    );

    const textarea = screen.getByPlaceholderText(
      "Tell people a little about yourself..."
    );

    await user.clear(textarea);
    await user.type(textarea, "My updated bio");

    expect(screen.getByText("14/300 characters")).toBeTruthy();

    await user.click(
      screen.getByRole("button", { name: "Save Bio" })
    );

    expect(
      await screen.findByText("My updated bio")
    ).toBeTruthy();

    expect(
      await screen.findByText("Bio updated successfully!")
    ).toBeTruthy();

    const saveCall = window.fetch.mock.calls.find(
      ([url, options]) =>
        url.endsWith("/users/me/bio") &&
        options.method === "PATCH"
    );

    expect(saveCall).toBeTruthy();

    expect(JSON.parse(saveCall[1].body)).toEqual({
      bio: "My updated bio",
    });
  });

  test("allows the owner to cancel editing their bio", async () => {
    const user = userEvent.setup();

    mockProfileFetch();

    renderProfile();

    await screen.findByText("Hello there");

    await user.click(
      screen.getByRole("button", { name: "Edit Bio" })
    );

    const textarea = screen.getByPlaceholderText(
      "Tell people a little about yourself..."
    );

    await user.clear(textarea);
    await user.type(textarea, "Temporary changes");

    await user.click(
      screen.getByRole("button", { name: "Cancel" })
    );

    expect(screen.getByText("Hello there")).toBeTruthy();

    expect(
      screen.queryByText("Temporary changes")
    ).toBeNull();
  });

  test("does not allow visitors to edit another user's bio", async () => {
    mockProfileFetch({
      user: {
        ...mockUser,
        _id: "user-2",
        username: "sarah",
        bio: "Sarah's bio",
      },
    });

    renderProfile("/profile/user-2");

    expect(
      await screen.findByRole("heading", { name: "sarah" })
    ).toBeTruthy();

    expect(screen.getByText("Sarah's bio")).toBeTruthy();

    expect(
      screen.queryByRole("button", { name: "Edit Bio" })
    ).toBeNull();

    expect(
      window.fetch.mock.calls[0][0]
    ).toMatch(/\/users\/user-2$/);
  });

  test("displays the three most recent posts returned by the API", async () => {
    mockProfileFetch({ posts: mockPosts });

    renderProfile();

    expect(await screen.findByText("My first post")).toBeTruthy();
    expect(screen.getByText("My second post")).toBeTruthy();
    expect(screen.getByText("My third post")).toBeTruthy();

    expect(screen.getAllByRole("article")).toHaveLength(3);

    expect(
      window.fetch.mock.calls[1][0]
    ).toMatch(/\/posts\/user\/user-1$/);
  });

  test("shows an empty state when the user has no posts", async () => {
    mockProfileFetch({ posts: [] });

    renderProfile();

    expect(
      await screen.findByText("No posts yet.")
    ).toBeTruthy();

    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  test("shows a live preview and uploads a selected profile picture", async () => {
    const user = userEvent.setup();

    mockProfileFetch();

    window.fetch.mockResolvedValueOnce(
      mockResponse({
        user: {
          ...mockUser,
          profileImage: "/uploads/new-avatar.png",
        },
      })
    );

    renderProfile();

    await screen.findByText("john");

    const file = new File(
      ["dummy-image-bytes"],
      "new-avatar.png",
      { type: "image/png" }
    );

    const fileInput = document.querySelector('input[type="file"]');

    await user.upload(fileInput, file);

    const avatar = screen.getByAltText("john's avatar");

    expect(avatar.getAttribute("src")).toEqual(
      "blob:http://localhost:5173/mock-preview"
    );

    await user.click(
      screen.getByRole("button", { name: "Save Picture" })
    );

    await waitFor(() => {
      expect(avatar.getAttribute("src")).toContain(
        "/uploads/new-avatar.png"
      );
    });

    expect(
      await screen.findByText("Profile picture updated!")
    ).toBeTruthy();
  });
});
