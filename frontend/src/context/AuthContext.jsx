import { createContext, useContext, useState, useMemo} from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
	const [token, setToken] = useState(() => localStorage.getItem("token"));

	const login = (newToken) => {
		localStorage.setItem("token", newToken);
		setToken(newToken);
	};

	const logout = () => {
		localStorage.removeItem("token");
		setToken(null);
	};

	const value = {
		token,
		isLoggedIn: Boolean(token),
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
