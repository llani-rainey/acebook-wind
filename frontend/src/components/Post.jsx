import './Post.css'; 
import Comments from './Comments';

const BACKEND_URL = "http://localhost:3000";


function Post({ post }) {
  const { _id, message, imageUrl, author, createdAt } = post;

  return (
    <div className="post-card">
      <article>
        {(
          <header className="post-header">
            {author && <span className="post-author">{author}</span>}
            {createdAt && <time className="post-date">{createdAt}</time>}
          </header>
        )}

        {message && <p className="post-message">{message}</p>}

        {imageUrl && (
          <div className="post-image-container">
            <img 
              src={`${BACKEND_URL}${imageUrl}`} 
              alt={message ? `Image for: ${message.slice(0, 30)}...` : 'Post attachment'} 
              className="post-image"
            />
          </div>
        )}
      </article>

      {_id && <Comments postId={_id} />}
    </div>
  );
}

export default Post;
