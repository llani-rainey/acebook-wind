import { createContext, useContext, useState, useMemo, useEffect } from "react";
import { jwtDecode } from "jwt-decode";

const AuthContext = createContext(null);

// setTimeout can't wait longer than this (about 24.8 days)
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

// Returns the token's expiry time in ms, or null if it has no readable `exp`
function getExpiryMs(token) {
	try {
		const { exp } = jwtDecode(token);
		return typeof exp === "number" ? exp * 1000 : null;
	} catch {
		return null;
	}
}

function isExpired(token) {
	const expiryMs = getExpiryMs(token);
	return expiryMs !== null && expiryMs <= Date.now();
}

// Reads the stored token, discarding it if it has already expired
function getInitialToken() {
	const storedToken = localStorage.getItem("token");
	if (storedToken && isExpired(storedToken)) {
		localStorage.removeItem("token");
		return null;
	}
	return storedToken;
}

export function AuthProvider({ children }) {
	const [token, setToken] = useState(getInitialToken);
	const userId = useMemo(() => {
		if (!token) return null;

		try {
			return jwtDecode(token).sub;
		} catch {
			return null;
		}
	}, [token]);

	const login = (newToken) => {
		localStorage.setItem("token", newToken);
		setToken(newToken);
	};

	const logout = () => {
		localStorage.removeItem("token");
		setToken(null);
	};

	// Log out automatically when the current token expires
	useEffect(() => {
		if (!token) return;

		const expiryMs = getExpiryMs(token);
		if (expiryMs === null) return;

		const delay = expiryMs - Date.now();
		if (delay > MAX_TIMEOUT_MS) return;

		const timer = setTimeout(logout, Math.max(delay, 0));
		return () => clearTimeout(timer);
	}, [token]);

	const value = {
		token,
		userId,
		isLoggedIn: Boolean(token) && !isExpired(token),
		login,
		logout,
	};

	return <AuthContext value={value}> {children} </AuthContext>;
}

export function useAuth() {
	const context = useContext(AuthContext);

	if (context === null) {
		throw new Error("useAuth must be used inside an <AuthProvider>");
	}

	return context;
}
