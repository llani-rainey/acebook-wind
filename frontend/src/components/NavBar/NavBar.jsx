import { Link } from "react-router";
import "./NavBar.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHouse, faFan } from "@fortawesome/free-solid-svg-icons";

function NavBar(props) {
	return (
		<div className="navbar">
			<div className="logo_container">
				<Link to="/posts">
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
				<Link to="/signup">Sign Up</Link>
				<Link to="/login">Log In</Link>
				<Link to="/login">Log Out</Link>
			</div>
		</div>
	);
}

export default NavBar;
