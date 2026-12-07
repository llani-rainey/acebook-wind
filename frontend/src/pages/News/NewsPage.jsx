import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { getNews } from "../../services/news";
import { NewsCard } from "../../components/NewsCard";
import {useAuth} from "../../context/AuthContext"
import "./NewsPage.css";

export const NewsPage = () => {
  const [newsArticles, setNewsArticles] = useState([]);
  const [error, setError] = useState(null);
  const [loadingState, setLoadingState] = useState(true);
  const [articlesDisplayed, setArticlesDisplayed] = useState(10);
  const navigate = useNavigate();
  const { token } = useAuth();

  useEffect(() => {
    const fetchNewsArticles = async () => {
      try {
        if (!token) {
          navigate("/login");
          return;
        }
        const news = await getNews(token);
        setNewsArticles(news);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoadingState(false);
      }
    };
    fetchNewsArticles();
  }, [navigate, token]);
  if (error) {
    return <p>{error}</p>;
  }
  if (loadingState) {
    return <p>Loading News...</p>;
  }
  return (
    <div>
      {newsArticles.slice(0, articlesDisplayed).map((article) => {
        return (
          <NewsCard
            key={article.url}
            source={article.source?.name}
            author={article.author}
            title={article.title}
            description={article.description}
            url={article.url}
            image={article.urlToImage}
            publishedAt={article.publishedAt}
          />
        );
      })}
      {articlesDisplayed < newsArticles.length && (
        <button
          className="load-more-button"
          onClick={() => {
            setArticlesDisplayed((previous) => previous + 10);
          }}
        >
          Load more...
        </button>
      )}
    </div>
  );
};
