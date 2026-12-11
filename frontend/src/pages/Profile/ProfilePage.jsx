import { useState, useEffect } from "react";
import "./ProfilePage.css";
import Post from "../../components/Post";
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
    const [isEditingBio, setIsEditingBio] = useState(false);
    const [bioDraft, setBioDraft] = useState("");
    const [bioStatus, setBioStatus] = useState("");
    const [recentPosts, setRecentPosts] = useState([]);
    const [postsLoading, setPostsLoading] = useState(true);
    const [postsError, setPostsError] = useState("");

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

    useEffect(() => {
      if (!token || !currentUserId) return;

      const viewedUserId = profileId || currentUserId;

      const fetchUserPosts = async () => {
        setPostsLoading(true);
        setPostsError("");
        setRecentPosts([]);

        try {
          const res = await fetch(
            `${BACKEND_URL}/posts/user/${viewedUserId}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          const data = await res.json();

          if (!res.ok) {
            throw new Error(data.message || "Unable to retrieve posts");
          }

          if (!Array.isArray(data.posts)) {
              throw new Error("Unexpected response when retrieving posts");
          }
          setRecentPosts(data.posts);
        } catch (err) {
          console.error("Error fetching profile posts:", err);
          setPostsError(err.message);
        } finally {
          setPostsLoading(false);
        }
      };

      fetchUserPosts();
    }, [token, profileId, currentUserId]);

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
    
    const handleEditBio = () => {
      setBioDraft(user.bio || "");
      setBioStatus("");
      setIsEditingBio(true);
    };

    const handleCancelBio = () => {
      setBioDraft(user.bio || "");
      setBioStatus("");
      setIsEditingBio(false);
    };

    const handleSaveBio = async (e) => {
      e.preventDefault();

      try {
        const res = await fetch(`${BACKEND_URL}/users/me/bio`, {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ bio: bioDraft }),
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Failed to update bio");
        }

        
        setUser((prevUser) => ({ ...prevUser, ...data.user }));

        setBioDraft(data.user.bio || "");
        setIsEditingBio(false);
        setBioStatus("Bio updated successfully!");
      } catch (err) {
        setBioStatus(err.message);
      }
    };

    const handleProfileLike = async (postId) => {
      try {
        const res = await fetch(
          `${BACKEND_URL}/posts/${postId}/like`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Unable to like post");
        }

        setRecentPosts((currentPosts) =>
          currentPosts.map((post) =>
            post._id === postId
              ? { ...post, likes: data.post.likes }
              : post
          )
        );
      } catch (err) {
        console.error("Unable to like profile post:", err);
      }
    };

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
            <h4>Bio</h4>

            {isEditingBio ? (
              <form onSubmit={handleSaveBio}>
                <textarea
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  maxLength={300}
                  placeholder="Tell people a little about yourself..."
                  rows={4}
                />

                <p className="bio-character-count">
                  {bioDraft.length}/300 characters
                </p>

                <div className="bio-actions">
                  <button type="submit" className="fb-btn-primary">
                    Save Bio
                  </button>

                  <button type="button" onClick={handleCancelBio}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <p className="bio-text">
                  {user.bio || "No bio added yet."}
                </p>

                {isOwnProfile && (
                  <button
                    type="button"
                    onClick={handleEditBio}
                    className="fb-btn-primary"
                  >
                    Edit Bio
                  </button>
                )}
              </>
            )}

            {bioStatus && (
              <p className="upload-status">{bioStatus}</p>
            )}
          </div>

          <h3 className="fb-box-header">Interests</h3>
            <div className="fb-box-body">
            <p className="bio-text">
               {user.interests || "No interests added yet."}
            </p>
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

        {/* User's Own Posts */}
        <section className="fb-box">
          <h3 className="fb-box-header">
            {isOwnProfile ? "My Wall" : `${user.username}'s Wall`}
          </h3>

          <div className="fb-box-body">
            {postsLoading ? (
              <p>Loading posts...</p>
            ) : postsError ? (
              <p className="upload-status">{postsError}</p>
            ) : recentPosts.length === 0 ? (
              <div className="empty-state-box">
                No posts yet.
              </div>
            ) : (
              <div className="profile-posts">
                {recentPosts.map((post) => (
                  <Post
                    key={post._id}
                    post={post}
                    onLike={handleProfileLike}
                    now={Date.now()}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Future: Comments/Likes reactions?? */}
        <section className="fb-box">
          <h3 className="fb-box-header">Recent Reactions??</h3>
          <div className="fb-box-body">
            <div className="empty-state-box">
              Perhaps some recent comments on your posts, or likes, here?
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
