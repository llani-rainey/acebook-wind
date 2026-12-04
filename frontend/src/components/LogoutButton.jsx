import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import "./LogoutButton.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRightFromBracket } from "@fortawesome/free-solid-svg-icons";

function LogoutButton() {
	const navigate = useNavigate();
	const { logout } = useAuth();

	function logOut() {
		logout();
		navigate("/");
	}

	return (
		<button className="logout-button" onClick={logOut} aria-label="Log out">
			<FontAwesomeIcon icon={faArrowRightFromBracket} size="2x" />
		</button>
	);
}

export default LogoutButton;
