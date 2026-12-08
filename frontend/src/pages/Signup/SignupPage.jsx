import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { signup } from "../../services/authentication";

export function SignupPage() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    try {
      await signup(email, password, username);
      navigate("/login");
    } catch (err) {
      console.error(err);
      setError(err.message);
    }
  }

  function handleEmailChange(event) {
    setEmail(event.target.value);
  }

  function handleUsernameChange(event) {
		setUsername(event.target.value);
	}

  function handlePasswordChange(event) {
    setPassword(event.target.value);
  }

  return (
    <>
      <h2>Signup</h2>
      {error && <p role="alert">{error}</p>}
      <p>
        Already have an account? <Link to="/login">Log In</Link>
      </p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="email">Email:</label>
        <input
          id="email"
          type="text"
          value={email}
          onChange={handleEmailChange}
        />
				<label htmlFor="username">Username:</label>
				<input 
					id="username"
					type="text"
					value={username}
					onChange={handleUsernameChange}
				/>
        <label htmlFor="password">Password:</label>
        <input
          placeholder="Password"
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

