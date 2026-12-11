import { Link } from "react-router";
import { useAuth } from "../context/AuthContext";
import Comments from "./Comments";
import LikeButton from "./LikeButton";
import { formatTimeAgo } from "../utils/formatTimeAgo";
import "./Post.css";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;
const DEFAULT_AVATAR = "/images/fanStock.jpg";

function Post({ post, onLike, onDelete, now }) { 
	const { _id, message, imageUrl, author, createdAt } = post;
	const { userId } = useAuth();

	const isOwnPost = Boolean(userId) && author?._id === userId;

	const timeAgo = formatTimeAgo(createdAt, now);

	const avatarSrc = author?.profileImage?.startsWith("/uploads")
		? `${BACKEND_URL}${author.profileImage}`
		: author?.profileImage || DEFAULT_AVATAR;

	return (
		<article
			className="post-card"
			style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}
		>
			<Link to={`/profile/${author?._id}`}>
				<img
					src={avatarSrc}
					alt={author?.username || "User"}
					className="post-avatar"
					style={{
						width: "48px",
						height: "48px",
						borderRadius: "4px",
						objectFit: "cover",
						flexShrink: 0,
					}}
				/>
			</Link>

			<div className="post-content" style={{ flex: 1 }}>
				<p
					className="post-body"
					style={{ margin: "0 0 8px 0", lineHeight: "1.4" }}
				>
					<strong className="post-author">
						<Link to={`/profile/${author?._id}`}>
							{author?.username || "Unknown User"}
						</Link>
					</strong>
					{message && <span className="post-message">{message}</span>}
				</p>

				{imageUrl && (
					<div className="post-image-container" style={{ marginBottom: "8px" }}>
						<img
							src={`${BACKEND_URL}${imageUrl}`}
							alt={
								message
									? `Image for: ${message.slice(0, 30)}...`
									: "Post attachment"
							}
							className="post-image"
							style={{
								maxWidth: "100%",
								borderRadius: "2px",
								border: "1px solid #dfe3ee",
							}}
						/>
					</div>
				)}

				<footer
					className="post-footer"
					style={{
						fontSize: "12px",
						color: "#898f9c",
						display: "flex",
						gap: "6px",
						alignItems: "center",
					}}
				>
					<LikeButton
						likes={post.likes}
						currentUserId={userId}
						onLike={() => onLike?.(_id)}
					/>

					<span>·</span>

					<button type="button" className="post-action-link">
						Comment
					</button>

					{isOwnPost && (
						<>
							<span>·</span>
							<button
								type="button"
								className="post-action-link post-action-delete"
								onClick={() => onDelete?.(_id)}
							>
								Delete
							</button>
						</>
					)}

					{timeAgo && (
						<>
							<span>·</span>
							<time
								className="post-date"
								dateTime={createdAt}
								title={new Date(createdAt).toLocaleString()}
							>
								{timeAgo}
							</time>
						</>
					)}
				</footer>

				{_id && <Comments postId={_id} />}
			</div>
		</article>
	);
}

export default Post;
