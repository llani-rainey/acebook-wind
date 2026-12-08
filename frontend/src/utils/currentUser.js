// Reads the logged in user's id from the `sub` claim of their JWT.
// This is only used to decide what to show (e.g. edit/delete buttons on
// your own comments). The backend still checks permissions on every request.
export function getUserIdFromToken(token) {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json).sub ?? null;
  } catch {
    return null;
  }
}
