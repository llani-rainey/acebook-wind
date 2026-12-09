import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";

import "./App.css";
import { AuthProvider } from "./context/AuthContext";
import { LoginPage } from "./pages/Login/LoginPage";
import { SignupPage } from "./pages/Signup/SignupPage";
import { PostsPage } from "./pages/Posts/PostsPage";
import { FriendsPage } from "./pages/Friends/FriendsPage";
import { ProfilePage } from "./pages/Profile/ProfilePage";
import { NewsPage } from "./pages/News/NewsPage";
import { MainLayout } from "./layouts/MainLayout";
import { RootLayout } from "./layouts/RootLayout";
import { HomeRedirect } from "./pages/Home/HomeRedirect";

// docs: https://reactrouter.com/start/data/routing
const router = createBrowserRouter([
	{
		element: <RootLayout />,
		children: [
			{ 
				path: "/", 
				element: <HomeRedirect /> 
			},
			{
				path: "/login",
				element: <LoginPage />,
			},
			{
				path: "/signup",
				element: <SignupPage />,
			},
			{
				element: <MainLayout />,
				children: [
					{
						path: "/posts",
						element: <PostsPage />, // is this confusing? should we change to PostsPage?
					},
					{
						path: "/friends",
						element: <FriendsPage />,
					},
					{
						path: "/profile",
						element: <ProfilePage />,
					},
					{
						path: "/profile/:userId",
						element: <ProfilePage />,
					},
					{
						path: "/news",
						element: <NewsPage />,
					},
				],
			},
		],
	},
]);

function App() {
	return (
		<AuthProvider>
			<RouterProvider router={router} />
		</AuthProvider>
	);
}

export default App;

