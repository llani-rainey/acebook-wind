import { useState, useEffect } from "react";
import { useNavigate } from "react-router"
import { getPosts, toggleLike, deletePost } from "../../services/posts";
import { useAuth } from "../../context/AuthContext";
import "./PostsPage.css"

import Post from "../../components/Post";
import CreatePost from "../../components/CreatePost";
import SearchBar from "../../components/SearchBar";
import SortOptions from "../../components/SortOptions";

export function PostsPage() {
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [now, setNow] = useState(() => Date.now());

	const navigate = useNavigate();
  const { token, login, logout } = useAuth();
	
	useEffect(() => {
		const interval = setInterval(() => {
			setNow(Date.now());
		}, 60_000);
		return () => clearInterval(interval);
	}, []);

  async function fetchPosts() {
    if (!token) {
      navigate("/login");
      return;
    }
    
		try {
			const data = await getPosts(token);
			setPosts(data.posts);
			login(data.token);
		} catch (err) {
			console.error(err);
			logout();
			navigate("/login");
		}
	}


  useEffect(() => {
    fetchPosts();
  }, []);

  const visiblePosts = posts.filter((post) =>
    (post.message || "").toLowerCase().includes(search.toLowerCase()),
  );

  const sortedPosts = [...visiblePosts].sort((a, b) => {
    if (sort === "liked") {
      return (b.likes || []).length - (a.likes || []).length;
    }
    const timeA = new Date(a.createdAt || 0).getTime();
    const timeB = new Date(b.createdAt || 0).getTime();
    return sort === "newest" ? timeB - timeA : timeA - timeB;
  });

  async function handleLike(postId) {
    try {
      const data = await toggleLike(token, postId);

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post._id === postId ? { ...post, likes: data.post.likes } : post,
        ),
      );

      login(data.token);
    } catch (err) {
      console.error("Unable to toggle like:", err);
    }
  }

  async function handleDelete(postId) {
    if (!window.confirm("Delete this post? This can't be undone.")) return;

    try {
      const data = await deletePost(token, postId);

      setPosts((currentPosts) =>
        currentPosts.filter((post) => post._id !== postId),
      );

      login(data.token);
    } catch (err) {
      console.error("Unable to delete post:", err);
    }
  }

  return (
    <div className="posts-page">
      <h2 className="posts-heading">Posts</h2>
      <CreatePost onPostCreated={fetchPosts} />
      <div className="posts-controls">
        <SearchBar value={search} onChange={setSearch} />
        <SortOptions value={sort} onChange={setSort} />
      </div>
      <div className="posts" role="feed">
        {sortedPosts.map((post) => (
          <Post
            key={post._id}
            post={post}
            onLike={handleLike}
            onDelete={handleDelete}
            now={now}
          />
        ))}
      </div>
    </div>
  );
}
