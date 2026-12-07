import "./NewsCard.css"

export const NewsCard = (props) => {
  return (
    <a href={props.url} target="_blank" rel="noopener noreferrer" className="news-card">
      <article className="news-article">
        <h2 className="news-title">{props.title}</h2>
        {props.author && <p className="news-author">{props.author}</p>}
        {props.publishedAt && <p className="news-date">{new Date(props.publishedAt).toLocaleDateString("en-GB")}</p>}
        <img src={props.image || "/images/fanStock.jpg"} className="news-img" alt=""/>
        {props.description && <p className="news-desc">{props.description}</p>}
        <p className="news-source">{props.source || "Unknown source"}</p>
      </article>
    </a>
  );
};
