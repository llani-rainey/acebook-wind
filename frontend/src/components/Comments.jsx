import { useState, useEffect } from "react";
import {
	getComments,
	createComment,
	updateComment,
	deleteComment,
	toggleCommentLike,
} from "../services/comments";
import { getUserIdFromToken } from "../utils/currentUser";
import { useAuth } from "../context/AuthContext";
import LikeButton from "./LikeButton";
import "./Comments.css";

const MAX_LENGTH = 500;

function Comments({ postId }) {
	const [comments, setComments] = useState([]);
	const [body, setBody] = useState("");
	const [error, setError] = useState(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [editingId, setEditingId] = useState(null);
	const [editBody, setEditBody] = useState("");
	const { login } = useAuth();
	const [isSaving, setIsSaving] = useState(false);
	const [likingIds, setLikingIds] = useState(() => new Set());

	// The logged in user's id doesn't change while the page is open, so read it once.
	const [currentUserId] = useState(() =>
		getUserIdFromToken(localStorage.getItem("token")),
	);

	useEffect(() => {
		const token = localStorage.getItem("token");
		if (!token) return;

		let ignore = false;
		getComments(token, postId)
			.then((data) => {
				if (ignore) return;
				setComments(data.comments);
				login(data.token);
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
			login(data.token);
			setBody("");
		} catch (err) {
			setError(err.message);
		} finally {
			setIsSubmitting(false);
		}
	}

	function startEditing(comment) {
		setEditingId(comment._id);
		setEditBody(comment.body);
		setError(null);
	}

	function cancelEditing() {
		setEditingId(null);
		setEditBody("");
	}

	async function handleSaveEdit(event, commentId) {
		event.preventDefault();
		if (!editBody.trim()) return;

		setIsSaving(true);
		setError(null);
		try {
			const token = localStorage.getItem("token");
			const data = await updateComment(token, postId, commentId, editBody);
			setComments((prev) =>
				prev.map((c) => (c._id === commentId ? data.comment : c)),
			);
			login(data.token);
			cancelEditing();
		} catch (err) {
			setError(err.message);
		} finally {
			setIsSaving(false);
		}
	}

	async function handleDelete(commentId) {
		if (!window.confirm("Delete this comment?")) return;

		setError(null);
		try {
			const token = localStorage.getItem("token");
			const data = await deleteComment(token, postId, commentId);
			setComments((prev) => prev.filter((c) => c._id !== commentId));
			login(data.token);
		} catch (err) {
			setError(err.message);
		}
	}

	async function handleLike(commentId) {
		setError(null);
		setLikingIds((prev) => new Set(prev).add(commentId));
		try {
			const token = localStorage.getItem("token");
			const data = await toggleCommentLike(token, postId, commentId);
			setComments((prev) =>
				prev.map((c) => (c._id === commentId ? data.comment : c)),
			);
			login(data.token);
		} catch (err) {
			setError(err.message);
		} finally {
			setLikingIds((prev) => {
				const next = new Set(prev);
				next.delete(commentId);
				return next;
			});
		}
	}

	return (
		<section className="comments" aria-label="Comments">
			{comments.length > 0 && (
				<ul className="comments-list">
					{comments.map((comment) => {
						const isOwn =
							currentUserId && comment.author?._id === currentUserId;
						const isEditing = editingId === comment._id;
						const isEdited =
							comment.updatedAt && comment.updatedAt !== comment.createdAt;

						return (
							<li key={comment._id} className="comment">
								<span className="comment-author">
									{comment.author?.username || "Unknown user"}
								</span>

								{isEditing ? (
									<form
										className="comment-edit-form"
										onSubmit={(event) => handleSaveEdit(event, comment._id)}
									>
										<input
											type="text"
											value={editBody}
											onChange={(event) => setEditBody(event.target.value)}
											aria-label="Edit comment"
											maxLength={MAX_LENGTH}
											autoFocus
										/>
										<button
											type="submit"
											disabled={isSaving || !editBody.trim()}
										>
											{isSaving ? "Saving..." : "Save"}
										</button>
										<button type="button" onClick={cancelEditing}>
											Cancel
										</button>
									</form>
								) : (
									<p className="comment-body">
										{comment.body}
										{isEdited && (
											<span className="comment-edited"> (edited)</span>
										)}
									</p>
								)}

								<div className="comment-actions">
									<LikeButton
										likes={comment.likes}
										currentUserId={currentUserId}
										onLike={() => handleLike(comment._id)}
										itemLabel="comment"
										disabled={likingIds.has(comment._id)}
									/>
									{isOwn && !isEditing && (
										<>
											<button
												type="button"
												onClick={() => startEditing(comment)}
											>
												Edit
											</button>
											<button
												type="button"
												onClick={() => handleDelete(comment._id)}
											>
												Delete
											</button>
										</>
									)}
								</div>
							</li>
						);
					})}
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
