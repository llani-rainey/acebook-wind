import { Outlet } from "react-router";
import  NavBar  from "../components/NavBar/NavBar.jsx";

export function RootLayout() {
	return (
		<>
			<NavBar />
			<Outlet />
		</>
	);
}

