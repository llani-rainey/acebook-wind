import { useState, useEffect } from "react";
import { useNavigate } from "react-router";

import { getPosts } from "../../services/posts";
import Post from "../../components/Post";
import LogoutButton from "../../components/LogoutButton";
import CreatePost from "../../components/CreatePost";

export function PostsPage() {
  const [posts, setPosts] = useState([]);
  const navigate = useNavigate();

  function fetchPosts() {                      
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    getPosts(token)
      .then((data) => {
        setPosts(data.posts);
        localStorage.setItem("token", data.token);
      })
      .catch((err) => {
        console.error(err);
        navigate("/login");
      });
  }

  useEffect(() => {
    fetchPosts();                               
  }, []);

  return (
    <>
      <h2>Posts</h2>
      <CreatePost onPostCreated={fetchPosts} /> 
      <div className="posts" role="feed">
        {posts.map((post) => (
          <Post post={post} key={post._id} />
        ))}
      </div>
      <LogoutButton />
    </>
  );
}