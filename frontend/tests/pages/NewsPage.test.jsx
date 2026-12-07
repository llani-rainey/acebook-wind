import { NewsPage } from "../../src/pages/News/NewsPage";
import { render, screen, within, fireEvent } from "@testing-library/react";
import { getNews } from "../../src/services/news";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router";
import { AuthProvider } from "../../src/context/AuthContext";

const testArticles = [
  {
    source: { id: null, name: "test source name 1" },
    author: "test author 1",
    title: "test title 1",
    description: "test desc 1",
    url: "https://example.com/article-1",
    urlToImage: "https://example.com/img-1",
    publishedAt: "2026-12-25T00:00:00Z",
    content: "test content 1",
  },
  {
    source: { id: null, name: "test source name 2" },
    author: "test author 2",
    title: "test title 2",
    description: "test desc 2",
    url: "https://example.com/article-2",
    urlToImage: "https://example.com/img-2",
    publishedAt: "2026-12-26T00:00:00Z",
    content: "test content 2",
  },
];

vi.mock("../../src/services/news");

const renderNewsPage = () => {
  render(
    <AuthProvider>
      <MemoryRouter>
        <NewsPage />
      </MemoryRouter>
    </AuthProvider>,
  );
};

describe("NewsPage", () => {
  beforeEach(() => {
    localStorage.setItem("token", "testToken");
    vi.clearAllMocks()
  });
  afterEach(() => {
    localStorage.removeItem("token");
  });

  test("Displays news cards correctly when retrieval succeeds.", async () => {
    getNews.mockResolvedValueOnce(testArticles);
    renderNewsPage();
    const firstCard = await screen.findByRole("link", {
      name: /test title 1/i,
    });
    expect(firstCard).toHaveAttribute("href", "https://example.com/article-1");
    expect(
      within(firstCard).getByRole("heading", { name: "test title 1" }),
    ).toBeInTheDocument();
    expect(within(firstCard).getByText("test author 1")).toBeInTheDocument();
    expect(within(firstCard).getByText("25/12/2026")).toBeInTheDocument();
    expect(within(firstCard).getByRole("presentation")).toHaveAttribute(
      "src",
      "https://example.com/img-1",
    );
    expect(within(firstCard).getByText("test desc 1")).toBeInTheDocument();
    expect(
      within(firstCard).getByText("test source name 1"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "test title 2" }),
    ).toBeInTheDocument();
    expect(getNews).toHaveBeenCalledWith("testToken");
  });

  test("Displays a loading message while retrieving articles.", () => {
    getNews.mockReturnValueOnce(new Promise(() => {}));
    renderNewsPage();
    expect(screen.getByText("Loading News...")).toBeInTheDocument();
  });

  test("Displays an error message when retrieval fails.", async () => {
    getNews.mockRejectedValueOnce(new Error("Failed to fetch"));
    renderNewsPage();
    expect(await screen.findByText("Failed to fetch")).toBeInTheDocument();
  });

  test("Pagination", async () => {
    getNews.mockResolvedValueOnce(
      Array.from({ length: 25 }, (_, index) => {
        return {
          source: { id: null, name: `test source name ${index + 1}` },
          author: `test author ${index + 1}`,
          title: `test title ${index + 1}`,
          description: `test desc ${index + 1}`,
          url: `https://example.com/article-${index + 1}`,
          urlToImage: `https://example.com/img-${index + 1}`,
          publishedAt: `2026-12-25T00:00:00Z`,
          content: `test content ${index + 1}`,
        };
      }),
    );
    renderNewsPage();
    let articles = await screen.findAllByRole("article");
    expect(articles).toHaveLength(10);
    fireEvent.click(screen.getByRole("button", { name: "Load more..." }));
    articles = await screen.findAllByRole("article");
    expect(articles).toHaveLength(20);
    fireEvent.click(screen.getByRole("button", { name: "Load more..." }));
    articles = await screen.findAllByRole("article");
    expect(articles).toHaveLength(25);
    expect(
      screen.queryByRole("button", { name: "Load more..." }),
    ).not.toBeInTheDocument();
  });

  test("Displays default info for missing fields", async () => {
    getNews.mockResolvedValueOnce([
      {
        source: null,
        author: "",
        title: "test title 1",
        description: "",
        url: "https://example.com/article-1",
        urlToImage: "",
        publishedAt: "",
        content: "",
      },
    ]);
    renderNewsPage();
    const firstCard = await screen.findByRole("link", {
      name: /test title 1/i,
    });
    expect(within(firstCard).getAllByRole("paragraph")).toHaveLength(1);
    expect(within(firstCard).getByText("Unknown source")).toBeInTheDocument();
    expect(within(firstCard).getByRole("presentation")).toHaveAttribute(
      "src",
      "/images/fanStock.jpg",
    );
  });
});
