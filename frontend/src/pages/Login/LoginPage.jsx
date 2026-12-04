import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";

import { login as loginRequest } from "../../services/authentication";

export function LoginPage() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const navigate = useNavigate();
	const { login } = useAuth();

	async function handleSubmit(event) {
		event.preventDefault();
		try {
			const token = await loginRequest(email, password);
			login(token);
			navigate("/posts");
		} catch (err) {
			console.error(err);
			navigate("/login");
		}
	}

	function handleEmailChange(event) {
		setEmail(event.target.value);
	}

	function handlePasswordChange(event) {
		setPassword(event.target.value);
	}

	return (
		<>
			<h2>Login</h2>
			<form onSubmit={handleSubmit}>
				<label htmlFor="email">Email:</label>
				<input
					id="email"
					type="text"
					value={email}
					onChange={handleEmailChange}
				/>
				<label htmlFor="password">Password:</label>
				<input
					id="password"
					type="password"
					value={password}
					onChange={handlePasswordChange}
				/>
				<input role="submit-button" id="submit" type="submit" value="Submit" />
			</form>
		</>
	);
}
