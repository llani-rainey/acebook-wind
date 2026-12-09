import { useState } from "react";
import { useNavigate, Link } from "react-router";
import { useAuth } from "../../context/AuthContext";
import "../../styles/Auth.css";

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
    <div className="auth-container">
      <h1 className="auth-heading">Login</h1>
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-form-label" htmlFor="identifier">
          Email or username:
        </label>
        <input
          id="identifier"
          type="text"
          value={identifier}
          onChange={handleIdentifierChange}
          className="auth-input-field"
          placeholder="FanSolo77"
          required
          autoComplete="username"
        />
        <label className="auth-form-label" htmlFor="password">
          Password:
        </label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={handlePasswordChange}
          className="auth-input-field"
          placeholder="Password"
          required
          autoComplete="current-password"
        />
        <input
          id="submit"
          type="submit"
          value="Log In"
          className="auth-submit-btn"
        />
      </form>
      <Link className="auth-switch-method-link" to="/signup">
        Don't have an account? Sign up here
      </Link>
    </div>
  );
}
