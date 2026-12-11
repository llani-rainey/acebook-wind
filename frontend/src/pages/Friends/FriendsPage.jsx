import { useState, useEffect } from "react";
import { useNavigate } from "react-router";

import { getFriends } from "../../services/friends";
import { FriendCard } from "../../components/FriendCard";
import { useAuth } from "../../context/AuthContext";
import { UserSearch } from "../../components/UserSearch";
import "./FriendsPage.css";

export function FriendsPage() {
  const [friends, setFriends] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { token, login } = useAuth();

  useEffect(() => {
    // Empty dependency array on purpose: this runs once on mount. If `token`
    // were a dependency, every refresh would re-trigger the fetch, which
    // refreshes the token again, and the page would loop.
    if (!token) {
      navigate("/login");
      return;
    }

    getFriends(token)
      .then((data) => {
        setFriends(data.friends);
        login(data.token);
      })
      .catch((err) => {
        console.error(err);
        setError(err.message);
      })
      .finally(() => setIsLoading(false));
  }, []);

  // A card is only removed once the server confirms the removal, so this
  // filters the list we already have rather than refetching it.
  function handleFriendChanged(changedFriend, nowFriend) {
    if (nowFriend) return;
    setFriends((current) =>
      current.filter((friend) => friend._id !== changedFriend._id),
    );
  }

  // Sorted client-side, like PostsPage sorts its posts. Copy first, then
  // sort, so the original array from the service is never mutated.
  const sortedFriends = [...friends].sort((a, b) =>
    a.username.localeCompare(b.username),
  );

  return (
    <section className="friends-page">
      <h2 className="friends-title">Friends</h2>

      <UserSearch />

      {isLoading && <p className="friends-status">Loading friends...</p>}

      {!isLoading && error && (
        <div className="friends-error" role="alert">
          <p>{error}</p>
        </div>
      )}

      {!isLoading && !error && sortedFriends.length === 0 && (
        <div className="empty-state-box">
          You haven&apos;t added any friends yet.
        </div>
      )}

      {!isLoading && !error && sortedFriends.length > 0 && (
        <div className="friends-list">
          {sortedFriends.map((friend) => (
            <FriendCard
              friend={friend}
              key={friend._id}
              onChanged={handleFriendChanged}
            />
          ))}
        </div>
      )}
    </section>
  );
}