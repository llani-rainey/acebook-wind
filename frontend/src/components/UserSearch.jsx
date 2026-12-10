import { useState } from "react";
import { Link } from "react-router";
import { searchUsers } from "../services/users";
import { useAuth } from "../context/AuthContext";
import "./FriendCard.css";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;
const DEFAULT_AVATAR = "/images/fanStock.jpg";

function getAvatar(user) {
  if (user.profileImage?.startsWith("/uploads")) {
    return `${BACKEND_URL}${user.profileImage}`;
  }
  return user.profileImage || DEFAULT_AVATAR;
}

export function UserSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState("");
  const { token, login } = useAuth();

  async function handleSubmit(event) {
    event.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setError("");
    try {
      const data = await searchUsers(token, query.trim());
      setResults(data.users);
      login(data.token);
    } catch (err) {
      setError(err.message);
      setResults([]);
    } finally {
      setHasSearched(true);
      setIsSearching(false);
    }
  }

  return (
    <div className="user-search" style={{ marginBottom: "20px" }}>
      <form onSubmit={handleSubmit} style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search for users"
          aria-label="Search for users"
          style={{ flex: 1, padding: "6px" }}
        />
        <button type="submit" disabled={isSearching}>
          {isSearching ? "Searching..." : "Search"}
        </button>
      </form>

      {error && (
        <p role="alert" style={{ color: "var(--color-danger)", fontSize: "14px" }}>
          {error}
        </p>
      )}

      {hasSearched && !error && results.length === 0 && (
        <p className="friends-status">No users found</p>
      )}

      {results.map((user) => (
        <article className="friend-card" key={user._id}>
          <img src={getAvatar(user)} alt={user.username} className="friend-avatar" />
          <Link to={`/profile/${user._id}`} className="friend-username">
            {user.username}
          </Link>
        </article>
      ))}
    </div>
  );
}