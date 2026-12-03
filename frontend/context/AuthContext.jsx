import { createContext, useContext, useState } from "react";

const authContext = createContext(null);

export function AuthProvider({ children }) {
	const [token, setToken] = useState(() => localStorage.getItem("token"));
}
