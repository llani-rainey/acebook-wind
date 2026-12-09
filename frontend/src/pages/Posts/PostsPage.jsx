import { useState, useEffect } from "react";
import { useNavigate } from "react-router";

import { getPosts } from "../../services/posts";
import Post from "../../components/Post";
import CreatePost from "../../components/CreatePost";
import SearchBar from "../../components/SearchBar";
import SortOptions from "../../components/SortOptions";
import { useAuth } from "../../context/AuthContext";

export function PostsPage() {
	const [posts, setPosts] = useState([]);
	const [search, setSearch] = useState("");
	const [sort, setSort] = useState("newest");
	const [now, setNow] = useState(() => Date.now());

	const navigate = useNavigate();
	const { login } = useAuth();
	
	useEffect(() => {
		const interval = setInterval(() => {
		setNow(Date.now());
		}, 60_000);
		return () => clearInterval(interval)
	}, []);

	function fetchPosts() {
		const token = localStorage.getItem("token");
		if (!token) {
			navigate("/login");
			return;
		}

		getPosts(token)
			.then((data) => {
				setPosts(data.posts);
				login(data.token);
			})
			.catch((err) => {
				console.error(err);
				navigate("/login");
			});
	}

	useEffect(() => {
		fetchPosts();
	}, []);

	const visiblePosts = posts.filter((post) =>
		(post.message || "").toLowerCase().includes(search.toLowerCase())
	);

	const sortedPosts = [...visiblePosts].sort((a, b) => {
		if (sort === "liked") {
			return (b.likes || []).length - (a.likes || []).length;
		}
		const timeA = new Date(a.createdAt || 0).getTime();
		const timeB = new Date(b.createdAt || 0).getTime();
		return sort === "newest" ? timeB - timeA : timeA - timeB;
  	});

	return (
		<>
			<h2>Posts</h2>
			<CreatePost onPostCreated={fetchPosts} />
			<SearchBar value={search} onChange={setSearch} />
			<SortOptions value={sort} onChange={setSort} />
			<div className="posts" role="feed">
				{sortedPosts.map((post) => (
					<Post post={post} now={now} key={post._id} />
				))}
			</div>
		</>
	);
}