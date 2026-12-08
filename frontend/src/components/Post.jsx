import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeart } from "@fortawesome/free-regular-svg-icons";
import { faHeart as solidHeart } from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "../context/AuthContext";
import "./Post.css";

const BACKEND_URL = "http://localhost:3000";

function LikeButton({ post, currentUserId, onLike }) {
	const isLiked = (post.likes || []).includes(currentUserId);

	return (
		<div className="like-container">
			<button
				className="like-button"
				aria-label={isLiked ? "Unlike post" : "Like post"}
				onClick={() => onLike(post._id)}
			>
				<FontAwesomeIcon icon={isLiked ? solidHeart : faHeart} />
			</button>
		</div>
	);
}

function Post({ post, onLike }) {
	const { message, imageUrl, author, createdAt } = post;
	const { userId } = useAuth();

	return (
		<article className="post-card">
			<header className="post-header">
				{author && <span className="post-author">{author}</span>}
				{createdAt && <time className="post-date">{createdAt}</time>}
			</header>

			{message && <p className="post-message">{message}</p>}

			{imageUrl && (
				<div className="post-image-container">
					<img
						src={`${BACKEND_URL}${imageUrl}`}
						alt={
							message
								? `Image for: ${message.slice(0, 30)}...`
								: "Post attachment"
						}
						className="post-image"
					/>
				</div>
			)}

			<LikeButton post={post} currentUserId={userId} onLike={onLike} />
		</article>
	);
}

export default Post;
