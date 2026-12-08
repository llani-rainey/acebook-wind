import { Navigate } from "react-router";
import { useAuth } from "../../context/AuthContext";

// Unauthenticated visitors land on the sign-up page; logged-in
// users go straight to their feed.
export function HomeRedirect() {
  const { isLoggedIn } = useAuth();
  return <Navigate to={isLoggedIn ? "/posts" : "/signup"} replace />;
}