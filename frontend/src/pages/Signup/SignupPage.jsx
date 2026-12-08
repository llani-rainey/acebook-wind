import { useState } from "react";
import { useNavigate, Link } from "react-router";
import "../../styles/Auth.css";

import { signup } from "../../services/authentication";

export function SignupPage() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [error, setError] = useState(null);

  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      setError(null);
      if (password === passwordConfirmation) {
        await signup(email, password, username);
        navigate("/login");
      } else {
        throw new Error("Passwords do not match");
      }
    } catch (error) {
      setError(error.message);
      setPassword("");
      setPasswordConfirmation("");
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

  function handlePasswordConfirmationChange(event) {
    setPasswordConfirmation(event.target.value);
  }
  return (
    <div className="auth-container">
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
      <h1 className="auth-heading">Signup</h1>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="email" className="auth-form-label">
          Email:
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={handleEmailChange}
          placeholder="breeze.lover@gmail.com"
          required
          className="auth-input-field"
          autoComplete="email"
        />
        <label htmlFor="username" className="auth-form-label">
          Username:
        </label>
        <input
          id="username"
          type="text"
          value={username}
          onChange={handleUsernameChange}
          placeholder="FanSolo77"
          required
          className="auth-input-field"
          autoComplete="username"
        />
        <label htmlFor="password" className="auth-form-label">
          Password:
        </label>
        <input
          placeholder="Password"
          id="password"
          type="password"
          value={password}
          onChange={handlePasswordChange}
          required
          minLength={8}
          maxLength={64}
          className="auth-input-field"
          autoComplete="new-password"
        />
        <label htmlFor="password-confirm" className="auth-form-label">
          Confirm Password:
        </label>
        <input
          placeholder="Confirm Password"
          id="password-confirm"
          type="password"
          value={passwordConfirmation}
          onChange={handlePasswordConfirmationChange}
          required
          minLength={8}
          maxLength={64}
          className="auth-input-field"
          autoComplete="new-password"
        />
        <input
          id="submit"
          type="submit"
          value="Create Account"
          className="auth-submit-btn"
        />
      </form>
      <Link className="auth-switch-method-link" to="/login">
        Already have an account? Log in here
      </Link>
    </div>
  );
}

