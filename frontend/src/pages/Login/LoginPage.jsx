import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";

import { login as loginRequest } from "../../services/authentication";

export function LoginPage() {
	const [identifier, setIdentifier] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const navigate = useNavigate();
	const { login } = useAuth();

	async function handleSubmit(event) {
		event.preventDefault();
		setError("");
		try {
			const token = await loginRequest(identifier, password);
			login(token);
			navigate("/posts");
		} catch (err) {
			console.error(err);
			setError(err.message);
		}
	}

	function handleIdentifierChange(event) {
		setIdentifier(event.target.value);
	}

	function handlePasswordChange(event) {
		setPassword(event.target.value);
	}

	return (
		<>
			<h2>Login</h2>
			{error && <p role="alert">{error}</p>}
			<form onSubmit={handleSubmit}>
				<label htmlFor="identifier">Email or username:</label>
				<input
					id="identifier"
					type="text"
					value={identifier}
					onChange={handleIdentifierChange}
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