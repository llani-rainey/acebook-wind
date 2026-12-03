import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faHouse,
  faUsers,
  faUserCircle,
  faWind,
} from "@fortawesome/free-solid-svg-icons";
import { NavLink } from "react-router";
import "./Sidebar.css"

export const Sidebar = () => {
  return (
    <nav className="sidebar">
      <NavLink to="/posts">
        <FontAwesomeIcon icon={faHouse} />
        Home
      </NavLink>
      <NavLink to="/friends">
        <FontAwesomeIcon icon={faUsers} />
        Friends
      </NavLink>
      <NavLink to="/profile">
        <FontAwesomeIcon icon={faUserCircle} />
        Profile
      </NavLink>
      <NavLink to="/news">
        <FontAwesomeIcon icon={faWind} />
        News
      </NavLink>
    </nav>
  );
};
