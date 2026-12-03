import { Link } from "react-router";
import { useAuth } from "../../context/AuthContext";
import LogoutButton from "../LogoutButton";
import "./NavBar.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHouse, faFan } from "@fortawesome/free-solid-svg-icons";

function NavBar() {
	const { isLoggedIn } = useAuth();
	return (
		<div className="navbar">
			<div className="logo_container">
				<Link to="/posts" aria-label="Home">
					<div className="navbar__logo">
						<FontAwesomeIcon icon={faFan} size="2x" />
						nlyFans
					</div>
				</Link>
			</div>
			<div className="nav_links_container">
				<Link to="/posts">
					<FontAwesomeIcon icon={faHouse} size="2x" />
				</Link>
				{isLoggedIn ? (
					<LogoutButton />
				) : (
					<>
						<Link to="/signup">Sign up</Link>
						<Link to="/login">Log in</Link>
					</>
				)}
			</div>
		</div>
	);
}

export default NavBar;
