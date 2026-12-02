import { useState } from "react";
import { createPost } from "../services/posts";

function CreatePost(props) {
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const token = localStorage.getItem("token");
    await createPost(token, message);
    setMessage("");
    props.onPostCreated();
  }                          

  return (                   
    <form onSubmit={handleSubmit}>
      <textarea
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        placeholder="Create post"
      />
      <button type="submit">Post</button>
    </form>
  );
}                            

export default CreatePost;