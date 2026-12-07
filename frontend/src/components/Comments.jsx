import { useState, useEffect } from "react";
import { getComments, createComment } from "../services/comments";
import "./Comments.css";

const MAX_LENGTH = 500;

function Comments({ postId }) {
  const [comments, setComments] = useState([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    let ignore = false;
    getComments(token, postId)
      .then((data) => {
        if (ignore) return;
        setComments(data.comments);
        localStorage.setItem("token", data.token);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      });

    return () => {
      ignore = true;
    };
  }, [postId]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!body.trim()) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      const data = await createComment(token, postId, body);
      setComments((prev) => [...prev, data.comment]);
      localStorage.setItem("token", data.token);
      setBody("");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="comments" aria-label="Comments">
      {comments.length > 0 && (
        <ul className="comments-list">
          {comments.map((comment) => (
            <li key={comment._id} className="comment">
              <span className="comment-author">
                {comment.author?.username || "Unknown user"}
              </span>
              <p className="comment-body">{comment.body}</p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="comment-form">
        <input
          type="text"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Write a comment..."
          aria-label="Write a comment"
          maxLength={MAX_LENGTH}
        />
        <button type="submit" disabled={isSubmitting || !body.trim()}>
          {isSubmitting ? "Commenting..." : "Comment"}
        </button>
      </form>

      {error && (
        <p className="comment-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

export default Comments;
