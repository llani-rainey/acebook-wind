import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { addFriend, removeFriend } from "../services/friends";

// Self-contained toggle button for the friendship between the logged-in
// user and `user`. Owns its own fetch, pending state, error message and
// token refresh, so any page that mounts it (the friends page, or another
// user's profile page) gets the same behaviour for free.

export const FriendButton = ({ user, isFriend, onChanged }) => {
  const [friendStatus, setFriendStatus] = useState(isFriend);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState(null);
  const { token, login } = useAuth();

  async function handleToggle() {
    setIsPending(true);
    setError(null);

    try {
      const data = friendStatus
        ? await removeFriend(token, user._id)
        : await addFriend(token, user._id);

      login(data.token);

      const nowFriend = !friendStatus;
      setFriendStatus(nowFriend);
      if (onChanged) onChanged(user, nowFriend);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="friend-button-wrapper">
      <button
        type="button"
        className="friend-button"
        disabled={isPending}
        onClick={handleToggle}
      >
        {friendStatus ? "Remove friend" : "Add friend"}
      </button>
      {error && (
        <p className="friend-button-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
