import { useState, useEffect } from "react";
import "./ProfilePage.css";
import { useParams } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { FriendButton } from "../../components/FriendButton";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL
const DEFAULT_AVATAR = "/images/fanStock.jpg"

export const ProfilePage = () => {
    const [user, setUser] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [status, setStatus] = useState("");
    const [isFriend, setIsFriend] = useState(false);
    const { userId: profileId } = useParams();
    const { token, userId: currentUserId } = useAuth();

    const isOwnProfile =
      !profileId || profileId === currentUserId;

    const endpoint = isOwnProfile
      ? "/users/me"
      : `/users/${profileId}`;

    useEffect(() => {
      if (!token) return;

      setUser(null);
      setIsFriend(false);

      fetch(`${BACKEND_URL}${endpoint}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
        .then((res) => {
          if (!res.ok) {
            throw new Error("Unable to retrieve profile");
          }

          return res.json();
        })
        .then((data) => {
          setUser(data.user);
          setIsFriend(Boolean(data.isFriend));
        })
        .catch((err) => console.error(err));

    }, [token, endpoint]);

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
          {isOwnProfile && (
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
          )}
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
          {!isOwnProfile && (
            <div className="profile-friend-action">
              <FriendButton
                user={user}
                isFriend={isFriend}
                onChanged={(_updatedUser, nowFriend) => setIsFriend(nowFriend)}
              />
            </div>
          )}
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
