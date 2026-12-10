import { useState, useEffect, useRef } from "react";
import { createPost } from "../services/posts";
import "./CreatePost.css"


function CreatePost(props) {
  const [message, setMessage] = useState("");
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!image) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(image);
    setPreviewUrl(objectUrl);

    // Cleanup function to prevent browser memory leaks
    return () => URL.revokeObjectURL(objectUrl);
  },[image]);

  function handleImageChange(event) {
    const file = event.target.files[0];
    if (file) {
      setImage(file);
    }
  }

  function handleRemoveImage() {
    setImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

   async function handleSubmit(event) {
    event.preventDefault();

    if (!message.trim() && !image) return;

    setIsSubmitting(true);
    setError("");
    try {
      const token = localStorage.getItem("token");

      await createPost(token, message, image);

      setMessage("");
      handleRemoveImage();
      props.onPostCreated();
    } catch (error) {
      console.error("Failed to create post:", error);
      setError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="create-post-form">
      <textarea
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        placeholder="Create post"
        rows="3"
      />
        {error && (
        <p role="alert" style={{ color: "var(--color-danger)", fontSize: "14px", margin: "8px 0 0 0" }}>
          {error}
        </p>
      )}

      {/* Image Preview Section */}
      {previewUrl && (
        <div className="image-preview-container" style={{ position: "relative", marginTop: "10px" }}>
          <img
            classname="image-preview"
            src={previewUrl}
            alt="Selected image preview"
            style={{ maxWidth: "100%", maxHeight: "300px", borderRadius: "8px", display: "block" }}
          />
          <button
            type="button"
            classname="remove-image-btn"
            onClick={handleRemoveImage}
            arai-label="Remove image"
            style={{
              position: "absolute",
              top: "8px",
              right: "8px",
              background: "rgba(0, 0, 0, 0.7)",
              color: "#fff",
              border: "none",
              borderRadius: "50%",
              width: "28px",
              height: "28px",
              cursor: "pointer",
              fontSize: "16px",
              lineHeight: "1",
            }}
          >
            &times;
          </button>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "10px" }}>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageChange}
        />

        <button type="submit" disabled={isSubmitting || (!message.trim() && !image)}>
          {isSubmitting ? "Posting..." : "Post"}
        </button>
      </div>
    </form>
  );
}                          

export default CreatePost;