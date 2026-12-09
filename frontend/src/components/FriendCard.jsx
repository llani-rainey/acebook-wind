import { Link } from "react-router";
import { FriendButton } from "./FriendButton";
import "./FriendCard.css";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;
const DEFAULT_AVATAR = "/images/fanStock.jpg";

export const FriendCard = ({ friend, onChanged }) => {
  const avatarSrc = friend.profileImage?.startsWith("/uploads")
    ? `${BACKEND_URL}${friend.profileImage}`
    : friend.profileImage || DEFAULT_AVATAR;

  return (
    <article className="friend-card">
      <img
        src={avatarSrc}
        alt={friend.username}
        className="friend-avatar"
      />
      <Link to={`/profile/${friend._id}`} className="friend-username">
        {friend.username}
      </Link>
      <FriendButton user={friend} isFriend={true} onChanged={onChanged} />
    </article>
  );
};
