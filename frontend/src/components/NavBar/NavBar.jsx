import { Link, useLocation } from "react-router";
import { useAuth } from "../../context/AuthContext";
import LogoutButton from "../LogoutButton";
import "./NavBar.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHouse, faFan } from "@fortawesome/free-solid-svg-icons";

function NavBar() {
	const { isLoggedIn } = useAuth();
	const { pathname } = useLocation();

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
				{isLoggedIn ? (
					<>
						<Link to="/posts">
							<FontAwesomeIcon icon={faHouse} size="2x" />
						</Link>
						<LogoutButton />
					</>
				) : (
					<>
						{pathname !== "/signup" && <Link to="/signup">Sign up</Link>}
						{pathname !== "/login" && <Link to="/login">Log in</Link>}
					</>
				)}
			</div>
		</div>
	);
}

export default NavBar;
