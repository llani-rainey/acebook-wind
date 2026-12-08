import { useState, useEffect } from "react";
import "./ProfilePage.css";
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL
const DEFAULT_AVATAR = "public/images/fanStock.jpg"

export const ProfilePage = () => {
    const [user, setUser] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [status, setStatus] = useState("");

    const token = localStorage.getItem("token");

    useEffect(() => {
        fetch(`${BACKEND_URL}/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
        })
        .then((res) => res.json())
        .then((data) => setUser(data.user))
        .catch((err) => console.error(err));
    }, [token]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!selectedFile) return;

        const formData = new FormData();
        formData.append("profileImage", selectedFile);

        try {
        const res = await fetch(`${BACKEND_URL}/users/me/profile-image`, {
            method: "PATCH",
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Upload failed");

        setUser(data.user);
        setSelectedFile(null);
        setPreviewUrl(null);
        setStatus("Profile picture updated!");
        } catch (err) {
        setStatus(err.message);
        }
    };

    if (!user) return <p>Loading profile...</p>;

    const currentAvatar = previewUrl
        ? previewUrl
        : user.profileImage?.startsWith("/uploads")
        ? `${BACKEND_URL}${user.profileImage}`
        : user.profileImage || DEFAULT_AVATAR;

    return (
    <div className="profile-layout">
      {/* LEFT COLUMN: Avatar, Upload & Mini Info */}
      <aside className="profile-left-col">
        <div className="profile-pic-wrapper">
          <img
            src={currentAvatar}
            alt={`${user.username}'s avatar`}
            className="profile-main-avatar"
          />
          <form onSubmit={handleUpload} className="avatar-upload-form">
            <label className="fb-file-label">
              Change Picture
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                hidden
              />
            </label>
            {selectedFile && (
              <button type="submit" className="fb-btn-primary">
                Save Picture
              </button>
            )}
          </form>
          {status && <p className="upload-status">{status}</p>}
        </div>

        <section className="fb-box">
          <h3 className="fb-box-header">Information</h3>
          <div className="fb-box-body">
            <p className="placeholder-text">Member since 2026</p>
            <p className="placeholder-text">Bio & details coming soon...</p>
          </div>
        </section>
      </aside>

      {/* CENTER COLUMN: User Header, Wall & Friends' Activity */}
      <main className="profile-center-col">
        <header className="profile-title-bar">
          <h1 className="profile-username">{user.username}</h1>
          <span className="profile-sub-status">Online</span>
        </header>

        {/* Future: User's Own Posts */}
        <section className="fb-box">
          <h3 className="fb-box-header">My Wall</h3>
          <div className="fb-box-body">
            <div className="empty-state-box">
              Your posts will appear here.
            </div>
          </div>
        </section>

        {/* Future: Most Recent Post by Friends */}
        <section className="fb-box">
          <h3 className="fb-box-header">Recent Friend Activity</h3>
          <div className="fb-box-body">
            <div className="empty-state-box">
              Latest updates from your friends will show up here.
            </div>
          </div>
        </section>
      </main>

      {/* RIGHT COLUMN: News & Recommended Friends */}
      <aside className="profile-right-col">
        <section className="fb-box">
          <h3 className="fb-box-header">News & Highlights</h3>
          <div className="fb-box-body">
            <div className="empty-state-box">
              Trending news items coming soon...
            </div>
          </div>
        </section>

        <section className="fb-box">
          <h3 className="fb-box-header">People You May Know</h3>
          <div className="fb-box-body">
            <div className="empty-state-box">
              Friend recommendations will appear here.
            </div>
          </div>
        </section>
      </aside>
    </div>
  );
};
