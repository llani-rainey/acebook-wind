import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeart } from "@fortawesome/free-regular-svg-icons";
import { faHeart as solidHeart } from "@fortawesome/free-solid-svg-icons";
import "./LikeButton.css";

// Heart button with a like count, shared by posts and comments.
// `itemLabel` names what is being liked, for the button's accessible name.
function LikeButton({ likes, currentUserId, onLike, itemLabel = "post", disabled = false }) {
	const isLiked = (likes || []).includes(currentUserId);
	const likeCount = likes?.length ?? 0;

	return (
		<div className="like-container">
			<button
				type="button"
				className="like-button"
				aria-label={isLiked ? `Unlike ${itemLabel}` : `Like ${itemLabel}`}
				aria-pressed={isLiked}
				onClick={onLike}
				disabled={disabled}
			>
				<FontAwesomeIcon icon={isLiked ? solidHeart : faHeart} />
			</button>
			{likeCount > 0 && <p className="like-counter">{likeCount}</p>}
		</div>
	);
}

export default LikeButton;
